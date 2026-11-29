import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { db, UPLOADS_DIR } from './server/db.ts';
import {
  HAZARD_CATEGORIES,
  RECIPIENT_LABEL,
  inferKecamatan,
  isWithinKotaMalang,
} from './src/utils/malangGeo.ts';

const PORT = 3000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 3;

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const VALID_HAZARD_LABELS = new Set(HAZARD_CATEGORIES.map((c) => c.label));
const STATUS_ORDER = ['Diterima', 'Diverifikasi', 'Ditangani'] as const;
type ReportStatus = (typeof STATUS_ORDER)[number];

// In-memory sliding window rate limiter for POST /api/reports (NFR-05)
const reportRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 8;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (reportRateMap.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    reportRateMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  reportRateMap.set(ip, timestamps);
  return true;
}

function detectImageTypeByMagicBytes(buf: Buffer): { ext: '.jpg' | '.png' | '.webp'; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

function generateTicketCode(): string {
  const year = new Date().getFullYear();
  for (let i = 0; i < 10; i++) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `KPOP-MLG-${year}-${suffix}`;
    const existing = db.prepare('SELECT 1 FROM reports WHERE ticket_code = ?').get(code);
    if (!existing) return code;
  }
  return `KPOP-MLG-${year}-${Date.now().toString().slice(-5)}`;
}

function signOfficerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'officer',
      exp: Date.now() + 8 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOfficerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'officer' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOfficerAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi petugas diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyOfficerToken(token)) {
    res.status(401).json({ error: 'Sesi petugas tidak valid atau telah berakhir.' });
    return;
  }
  next();
}

function hashPasscode(passcode: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPasscode(passcode: string): boolean {
  const envPass = process.env.DLH_OFFICER_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const row = db
    .prepare('SELECT passcode_hash, salt FROM officer_auth WHERE id = 1')
    .get() as { passcode_hash: string; salt: string } | undefined;
  if (!row) return false;
  const { hash } = hashPasscode(passcode, row.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(row.passcode_hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

interface ReportRow {
  id: number;
  ticket_code: string;
  lat: number;
  lng: number;
  kecamatan: string;
  address_landmark: string | null;
  tree_id: number | null;
  tree_code: string | null;
  hazard_category: string;
  description: string | null;
  reporter_name: string | null;
  reporter_contact: string | null;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
}

function hydrateReport(row: ReportRow, includePrivate: boolean) {
  const photos = db
    .prepare('SELECT id, filename, mime_type, size_bytes FROM report_photos WHERE report_id = ? ORDER BY id ASC')
    .all(row.id) as Array<{ id: number; filename: string; mime_type: string; size_bytes: number }>;

  const history = db
    .prepare('SELECT status, note, changed_at FROM report_status_history WHERE report_id = ? ORDER BY id ASC')
    .all(row.id) as Array<{ status: ReportStatus; note: string; changed_at: string }>;

  const base = {
    ticketCode: row.ticket_code,
    lat: row.lat,
    lng: row.lng,
    kecamatan: row.kecamatan,
    addressLandmark: row.address_landmark,
    treeId: row.tree_id,
    treeCode: row.tree_code,
    hazardCategory: row.hazard_category,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    recipient: RECIPIENT_LABEL,
    photos: photos.map((p) => ({
      id: p.id,
      filename: p.filename,
      url: `/api/uploads/${encodeURIComponent(p.filename)}`,
      mimeType: p.mime_type,
      sizeBytes: p.size_bytes,
    })),
    statusHistory: history.map((h) => ({
      status: h.status,
      note: h.note,
      changedAt: h.changed_at,
    })),
  };

  if (includePrivate) {
    return {
      ...base,
      reporterName: row.reporter_name,
      reporterContact: row.reporter_contact,
    };
  }
  return base;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: MAX_FILES,
    fileSize: MAX_FILE_BYTES,
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/stats', (_req, res) => {
    const totalTrees = (db.prepare('SELECT COUNT(*) as cnt FROM trees').get() as { cnt: number }).cnt;
    const totalReports = (db.prepare('SELECT COUNT(*) as cnt FROM reports').get() as { cnt: number }).cnt;
    const verifiedOrHandledReports = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM reports WHERE status IN ('Diverifikasi', 'Ditangani')")
        .get() as { cnt: number }
    ).cnt;
    const handledReports = (
      db.prepare("SELECT COUNT(*) as cnt FROM reports WHERE status = 'Ditangani'").get() as { cnt: number }
    ).cnt;

    res.json({
      totalTrees,
      totalReports,
      verifiedOrHandledReports,
      handledReports,
      kecamatanCount: 5,
    });
  });

  app.get('/api/trees', (req, res) => {
    const kecamatan = typeof req.query.kecamatan === 'string' ? req.query.kecamatan.trim() : '';
    const condition = typeof req.query.condition === 'string' ? req.query.condition.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    let sql = 'SELECT * FROM trees WHERE 1=1';
    const params: string[] = [];

    if (kecamatan && kecamatan !== 'Semua') {
      sql += ' AND kecamatan = ?';
      params.push(kecamatan);
    }
    if (condition && condition !== 'Semua') {
      sql += ' AND condition = ?';
      params.push(condition);
    }
    if (q) {
      sql += ' AND (LOWER(code) LIKE ? OR LOWER(common_name) LIKE ? OR LOWER(species) LIKE ? OR LOWER(address) LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    sql += ' ORDER BY code ASC';

    const rows = db.prepare(sql).all(...params) as Array<{
      id: number;
      code: string;
      species: string;
      common_name: string;
      kecamatan: string;
      address: string;
      lat: number;
      lng: number;
      condition: 'Sehat' | 'Perlu Pemangkasan' | 'Berisiko';
      height_meters: number;
      diameter_cm: number;
      last_inspected_at: string;
      maintenance_history: string;
    }>;

    res.json(
      rows.map((r) => ({
        id: r.id,
        code: r.code,
        species: r.species,
        commonName: r.common_name,
        kecamatan: r.kecamatan,
        address: r.address,
        lat: r.lat,
        lng: r.lng,
        condition: r.condition,
        heightMeters: r.height_meters,
        diameterCm: r.diameter_cm,
        lastInspectedAt: r.last_inspected_at,
        maintenanceHistory: JSON.parse(r.maintenance_history),
      }))
    );
  });

  app.post('/api/reports', (req, res) => {
    upload.array('photos', MAX_FILES)(req, res, (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError) {
          if (uploadErr.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ error: 'Ukuran setiap foto maksimal 5 MB.' });
            return;
          }
          if (uploadErr.code === 'LIMIT_FILE_COUNT' || uploadErr.code === 'LIMIT_UNEXPECTED_FILE') {
            res.status(400).json({ error: 'Maksimal 3 foto dapat diunggah dalam satu laporan.' });
            return;
          }
        }
        res.status(400).json({ error: 'Gagal memproses unggahan foto. Pastikan format JPG, PNG, atau WebP.' });
        return;
      }

      try {
        const clientSubmissionId =
          typeof req.body.clientSubmissionId === 'string' && req.body.clientSubmissionId.trim().length > 0
            ? req.body.clientSubmissionId.trim().slice(0, 64)
            : null;

        // Idempotency check (NFR-04: 1 submission produces 1 report)
        if (clientSubmissionId) {
          const existing = db
            .prepare('SELECT * FROM reports WHERE client_submission_id = ?')
            .get(clientSubmissionId) as ReportRow | undefined;
          if (existing) {
            res.status(200).json(hydrateReport(existing, false));
            return;
          }
        }

        const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
        if (!checkRateLimit(clientIp)) {
          res.status(429).json({
            error: 'Terlalu banyak pengiriman laporan dalam waktu singkat. Mohon tunggu beberapa menit sebelum mengirim laporan baru.',
          });
          return;
        }

        const lat = Number(req.body.lat);
        const lng = Number(req.body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          res.status(400).json({ error: 'Koordinat lokasi pohon tidak valid.' });
          return;
        }
        if (!isWithinKotaMalang(lat, lng)) {
          res.status(400).json({
            error: 'Lokasi berada di luar wilayah administratif Kota Malang. Layanan K-POP DLH hanya melayani area Kota Malang.',
          });
          return;
        }

        const hazardCategory =
          typeof req.body.hazardCategory === 'string' ? req.body.hazardCategory.trim() : '';
        if (!VALID_HAZARD_LABELS.has(hazardCategory)) {
          res.status(400).json({ error: 'Pilih kategori bahaya yang valid dari daftar yang tersedia.' });
          return;
        }

        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        if (files.length < 1 || files.length > MAX_FILES) {
          res.status(400).json({ error: 'Wajib mengunggah 1 hingga 3 foto kondisi pohon.' });
          return;
        }

        const verifiedFiles: Array<{ buffer: Buffer; filename: string; mime: string; size: number }> = [];
        for (const file of files) {
          if (file.size > MAX_FILE_BYTES) {
            res.status(400).json({ error: `Foto "${file.originalname}" melebihi batas maksimal 5 MB.` });
            return;
          }
          const detected = detectImageTypeByMagicBytes(file.buffer);
          if (!detected) {
            res.status(400).json({
              error: `Berkas "${file.originalname}" bukan gambar JPG, PNG, atau WebP yang valid.`,
            });
            return;
          }
          verifiedFiles.push({
            buffer: file.buffer,
            filename: `${crypto.randomUUID()}${detected.ext}`,
            mime: detected.mime,
            size: file.buffer.length,
          });
        }

        const addressLandmark =
          typeof req.body.addressLandmark === 'string' && req.body.addressLandmark.trim()
            ? req.body.addressLandmark.trim().slice(0, 240)
            : null;
        const description =
          typeof req.body.description === 'string' && req.body.description.trim()
            ? req.body.description.trim().slice(0, 1000)
            : null;
        const reporterName =
          typeof req.body.reporterName === 'string' && req.body.reporterName.trim()
            ? req.body.reporterName.trim().slice(0, 100)
            : null;
        const reporterContact =
          typeof req.body.reporterContact === 'string' && req.body.reporterContact.trim()
            ? req.body.reporterContact.trim().slice(0, 60)
            : null;

        let treeId: number | null = null;
        let treeCode: string | null = null;
        if (req.body.treeId) {
          const parsedTreeId = Number(req.body.treeId);
          if (Number.isInteger(parsedTreeId) && parsedTreeId > 0) {
            const treeRow = db
              .prepare('SELECT id, code FROM trees WHERE id = ?')
              .get(parsedTreeId) as { id: number; code: string } | undefined;
            if (treeRow) {
              treeId = treeRow.id;
              treeCode = treeRow.code;
            }
          }
        }

        const kecamatan = inferKecamatan(lat, lng);
        const ticketCode = generateTicketCode();
        const nowIso = new Date().toISOString();

        // Save image files to disk with strict directory confinement
        for (const vf of verifiedFiles) {
          const destPath = path.resolve(UPLOADS_DIR, vf.filename);
          if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
            throw new Error('Invalid upload destination');
          }
          fs.writeFileSync(destPath, vf.buffer);
        }

        const insertResult = db
          .prepare(
            `INSERT INTO reports (
              ticket_code, client_submission_id, lat, lng, kecamatan, address_landmark,
              tree_id, tree_code, hazard_category, description, reporter_name, reporter_contact,
              status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Diterima', ?, ?)`
          )
          .run(
            ticketCode,
            clientSubmissionId,
            lat,
            lng,
            kecamatan,
            addressLandmark,
            treeId,
            treeCode,
            hazardCategory,
            description,
            reporterName,
            reporterContact,
            nowIso,
            nowIso
          );

        const reportId = Number(insertResult.lastInsertRowid);

        const insertPhoto = db.prepare(
          'INSERT INTO report_photos (report_id, filename, mime_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?)'
        );
        for (const vf of verifiedFiles) {
          insertPhoto.run(reportId, vf.filename, vf.mime, vf.size, nowIso);
        }

        db.prepare('INSERT INTO report_status_history (report_id, status, note, changed_at) VALUES (?, ?, ?, ?)').run(
          reportId,
          'Diterima',
          `Laporan masuk dan diterima oleh ${RECIPIENT_LABEL}.`,
          nowIso
        );

        const createdRow = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId) as unknown as ReportRow;
        res.status(201).json(hydrateReport(createdRow, false));
      } catch (err) {
        console.error('Error creating report:', err);
        res.status(500).json({ error: 'Terjadi kesalahan saat menyimpan laporan. Silakan coba lagi.' });
      }
    });
  });

  app.get('/api/reports/:ticketCode', (req, res) => {
    const code = req.params.ticketCode.trim().toUpperCase();
    if (!code || code.length > 40) {
      res.status(400).json({ error: 'Format Kode Tiket tidak valid.' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM reports WHERE UPPER(ticket_code) = ?')
      .get(code) as ReportRow | undefined;

    if (!row) {
      res.status(404).json({
        error: `Laporan dengan Kode Tiket "${code}" tidak ditemukan. Periksa kembali penulisan kode Anda.`,
      });
      return;
    }

    // Strictly omit reporterName & reporterContact for public tracking (NFR-05, Business Rule #10)
    res.json(hydrateReport(row, false));
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename);
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).send('Forbidden');
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Officer endpoints for Deliverable #8 (status update mechanism)
  app.get('/api/officer/auth-status', (_req, res) => {
    const envPass = process.env.DLH_OFFICER_PASSCODE?.trim();
    if (envPass) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    const row = db.prepare('SELECT 1 FROM officer_auth WHERE id = 1').get();
    res.json({
      configured: Boolean(row),
      source: row ? 'claimed' : 'unclaimed',
    });
  });

  app.post('/api/officer/claim', (req, res) => {
    if (process.env.DLH_OFFICER_PASSCODE?.trim()) {
      res.status(409).json({ error: 'Passcode petugas sudah dikonfigurasi melalui pengaturan server.' });
      return;
    }
    const existing = db.prepare('SELECT 1 FROM officer_auth WHERE id = 1').get();
    if (existing) {
      res.status(409).json({ error: 'Passcode petugas sudah pernah ditetapkan. Silakan masuk.' });
      return;
    }
    const passcode = typeof req.body.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Passcode minimal terdiri dari 6 karakter.' });
      return;
    }
    const { hash, salt } = hashPasscode(passcode);
    db.prepare('INSERT INTO officer_auth (id, passcode_hash, salt, claimed_at) VALUES (1, ?, ?, ?)').run(
      hash,
      salt,
      new Date().toISOString()
    );
    res.json({ token: signOfficerToken() });
  });

  app.post('/api/officer/login', (req, res) => {
    const passcode = typeof req.body.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Masukkan passcode petugas.' });
      return;
    }
    if (!verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Passcode petugas tidak sesuai.' });
      return;
    }
    res.json({ token: signOfficerToken() });
  });

  app.get('/api/officer/reports', requireOfficerAuth, (_req, res) => {
    const rows = db.prepare('SELECT * FROM reports ORDER BY created_at DESC').all() as unknown as ReportRow[];
    res.json(rows.map((r) => hydrateReport(r, true)));
  });

  app.patch('/api/officer/reports/:ticketCode/status', requireOfficerAuth, (req, res) => {
    const code = req.params.ticketCode.trim().toUpperCase();
    const row = db
      .prepare('SELECT * FROM reports WHERE UPPER(ticket_code) = ?')
      .get(code) as ReportRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Laporan tidak ditemukan.' });
      return;
    }

    const nextStatus = typeof req.body.nextStatus === 'string' ? req.body.nextStatus.trim() : '';
    const note =
      typeof req.body.note === 'string' && req.body.note.trim()
        ? req.body.note.trim().slice(0, 400)
        : '';

    const currentIdx = STATUS_ORDER.indexOf(row.status);
    const nextIdx = STATUS_ORDER.indexOf(nextStatus as ReportStatus);

    // Business Rule #5: Status hanya dapat maju sesuai urutan: Diterima -> Diverifikasi -> Ditangani
    if (nextIdx === -1 || nextIdx !== currentIdx + 1) {
      res.status(400).json({
        error: `Transisi status tidak valid. Status saat ini "${row.status}" hanya dapat dilanjutkan ke tahap berikutnya secara berurutan.`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const defaultNotes: Record<string, string> = {
      Diverifikasi: 'Laporan telah diverifikasi oleh petugas Bidang RTH — DLH Kota Malang.',
      Ditangani: 'Penanganan pohon di lapangan telah selesai dilaksanakan oleh tim Bidang RTH — DLH Kota Malang.',
    };

    db.prepare('UPDATE reports SET status = ?, updated_at = ? WHERE id = ?').run(nextStatus, nowIso, row.id);
    db.prepare('INSERT INTO report_status_history (report_id, status, note, changed_at) VALUES (?, ?, ?, ?)').run(
      row.id,
      nextStatus,
      note || defaultNotes[nextStatus],
      nowIso
    );

    const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(row.id) as unknown as ReportRow;
    res.json(hydrateReport(updated, true));
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`K-POP DLH Kota Malang server running on http://localhost:${PORT}`);
  });
}

startServer();
