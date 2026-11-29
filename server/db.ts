import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'kpop.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS trees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    species TEXT NOT NULL,
    common_name TEXT NOT NULL,
    kecamatan TEXT NOT NULL,
    address TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    condition TEXT NOT NULL CHECK(condition IN ('Sehat', 'Perlu Pemangkasan', 'Berisiko')),
    height_meters REAL NOT NULL,
    diameter_cm INTEGER NOT NULL,
    last_inspected_at TEXT NOT NULL,
    maintenance_history TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code TEXT NOT NULL UNIQUE,
    client_submission_id TEXT UNIQUE,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    kecamatan TEXT NOT NULL,
    address_landmark TEXT,
    tree_id INTEGER REFERENCES trees(id) ON DELETE SET NULL,
    tree_code TEXT,
    hazard_category TEXT NOT NULL,
    description TEXT,
    reporter_name TEXT,
    reporter_contact TEXT,
    status TEXT NOT NULL DEFAULT 'Diterima' CHECK(status IN ('Diterima', 'Diverifikasi', 'Ditangani')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS report_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS report_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK(status IN ('Diterima', 'Diverifikasi', 'Ditangani')),
    note TEXT NOT NULL,
    changed_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS officer_auth (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    passcode_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    claimed_at TEXT NOT NULL
  );
`);

function createSamplePngBuffer(bgRgb: [number, number, number], accentRgb: [number, number, number]): Buffer {
  const width = 320;
  const height = 220;
  const raw = Buffer.alloc((width * 3 + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      // Draw a clean botanical silhouette (trunk + tilted canopy + road stripe)
      const isGround = y > 175;
      const isTrunk = x > 148 && x < 174 && y > 92 && y <= 178 && Math.abs(x - (160 - (175 - y) * 0.12)) < 12;
      const dx = x - 148;
      const dy = y - 78;
      const isCanopy = dx * dx * 0.7 + dy * dy < 3200;

      if (isGround) {
        raw[px] = 104;
        raw[px + 1] = 114;
        raw[px + 2] = 106;
      } else if (isTrunk) {
        raw[px] = 92;
        raw[px + 1] = 68;
        raw[px + 2] = 48;
      } else if (isCanopy) {
        raw[px] = accentRgb[0];
        raw[px + 1] = accentRgb[1];
        raw[px + 2] = accentRgb[2];
      } else {
        raw[px] = bgRgb[0];
        raw[px + 1] = bgRgb[1];
        raw[px + 2] = bgRgb[2];
      }
    }
  }

  function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function chunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function seedDatabase(): void {
  const treeCountRow = db.prepare('SELECT COUNT(*) as cnt FROM trees').get() as { cnt: number };
  if (treeCountRow.cnt === 0) {
    const trees = [
      {
        code: 'MLG-KLJ-001',
        species: 'Samanea saman',
        commonName: 'Trembesi',
        kecamatan: 'Klojen',
        address: 'Jl. Besar Ijen (Depan Museum Brawijaya)',
        lat: -7.9718,
        lng: 112.6224,
        condition: 'Sehat',
        heightMeters: 18.5,
        diameterCm: 92,
        lastInspectedAt: '2026-10-14',
        maintenanceHistory: [
          { date: '2026-10-14', action: 'Inspeksi Berkala', notes: 'Tajuk seimbang, perakaran kuat, tidak ada tanda pelapukan.' },
          { date: '2026-04-08', action: 'Pemangkasan Ringan', notes: 'Pengurangan dahan kering sisi barat.' },
        ],
      },
      {
        code: 'MLG-KLJ-002',
        species: 'Pterocarpus indicus',
        commonName: 'Angsana',
        kecamatan: 'Klojen',
        address: 'Jl. Tugu (Sisi Utara Taman Tugu)',
        lat: -7.9773,
        lng: 112.6335,
        condition: 'Perlu Pemangkasan',
        heightMeters: 15.2,
        diameterCm: 68,
        lastInspectedAt: '2026-11-02',
        maintenanceHistory: [
          { date: '2026-11-02', action: 'Inspeksi Berkala', notes: 'Beberapa cabang rimbun mendekati lampu penerangan jalan.' },
          { date: '2026-02-19', action: 'Pemupukan & Perawatan Akar', notes: 'Penambahan media tanam di area trotoar.' },
        ],
      },
      {
        code: 'MLG-KLJ-003',
        species: 'Swietenia mahagoni',
        commonName: 'Mahoni',
        kecamatan: 'Klojen',
        address: 'Jl. Bandung (Depan MIN 1 Kota Malang)',
        lat: -7.9632,
        lng: 112.6229,
        condition: 'Berisiko',
        heightMeters: 16.0,
        diameterCm: 74,
        lastInspectedAt: '2026-11-18',
        maintenanceHistory: [
          { date: '2026-11-18', action: 'Evaluasi Risiko', notes: 'Batang bawah menunjukkan indikasi keropos, dijadwalkan pemangkasan tajuk untuk mengurangi beban angin.' },
        ],
      },
      {
        code: 'MLG-KLJ-004',
        species: 'Ficus benjamina',
        commonName: 'Beringin',
        kecamatan: 'Klojen',
        address: 'Alun-Alun Merdeka (Sudut Tenggara)',
        lat: -7.9829,
        lng: 112.6311,
        condition: 'Sehat',
        heightMeters: 21.0,
        diameterCm: 135,
        lastInspectedAt: '2026-09-25',
        maintenanceHistory: [
          { date: '2026-09-25', action: 'Inspeksi Berkala', notes: 'Pohon ikonik dalam kondisi sehat dan kokoh.' },
        ],
      },
      {
        code: 'MLG-LWK-001',
        species: 'Swietenia mahagoni',
        commonName: 'Mahoni',
        kecamatan: 'Lowokwaru',
        address: 'Jl. Veteran (Jalur Hijau Tengah)',
        lat: -7.9571,
        lng: 112.6163,
        condition: 'Sehat',
        heightMeters: 14.8,
        diameterCm: 64,
        lastInspectedAt: '2026-10-29',
        maintenanceHistory: [
          { date: '2026-10-29', action: 'Pemangkasan Tajuk', notes: 'Penataan kanopi agar tidak menutupi rambu lalu lintas.' },
        ],
      },
      {
        code: 'MLG-LWK-002',
        species: 'Delonix regia',
        commonName: 'Flamboyan',
        kecamatan: 'Lowokwaru',
        address: 'Jl. Soekarno-Hatta (Median Dekat Bundaran Pesawat)',
        lat: -7.9432,
        lng: 112.6176,
        condition: 'Perlu Pemangkasan',
        heightMeters: 11.4,
        diameterCm: 48,
        lastInspectedAt: '2026-11-05',
        maintenanceHistory: [
          { date: '2026-11-05', action: 'Inspeksi Berkala', notes: 'Cabang sisi timur memanjang ke badan jalan.' },
        ],
      },
      {
        code: 'MLG-LWK-003',
        species: 'Pterocarpus indicus',
        commonName: 'Angsana',
        kecamatan: 'Lowokwaru',
        address: 'Jl. MT Haryono (Depan Kawasan Dinoyo)',
        lat: -7.9401,
        lng: 112.6085,
        condition: 'Berisiko',
        heightMeters: 13.7,
        diameterCm: 59,
        lastInspectedAt: '2026-11-20',
        maintenanceHistory: [
          { date: '2026-11-20', action: 'Pemantauan Khusus', notes: 'Terdeteksi kemiringan 14 derajat akibat hujan lebat.' },
        ],
      },
      {
        code: 'MLG-LWK-004',
        species: 'Samanea saman',
        commonName: 'Trembesi',
        kecamatan: 'Lowokwaru',
        address: 'Jl. Tlogomas (Sisi Selatan Taman Singha Merjosari)',
        lat: -7.9348,
        lng: 112.6012,
        condition: 'Sehat',
        heightMeters: 17.3,
        diameterCm: 81,
        lastInspectedAt: '2026-10-10',
        maintenanceHistory: [
          { date: '2026-10-10', action: 'Inspeksi Berkala', notes: 'Pertumbuhan baik, bebas parasit.' },
        ],
      },
      {
        code: 'MLG-BLM-001',
        species: 'Samanea saman',
        commonName: 'Trembesi',
        kecamatan: 'Blimbing',
        address: 'Jl. Ahmad Yani (Depan Terminal Arjosari Selatan)',
        lat: -7.9324,
        lng: 112.6524,
        condition: 'Perlu Pemangkasan',
        heightMeters: 19.0,
        diameterCm: 88,
        lastInspectedAt: '2026-11-11',
        maintenanceHistory: [
          { date: '2026-11-11', action: 'Inspeksi Berkala', notes: 'Ranting tinggi mulai mendekati jaringan kabel utilitas.' },
        ],
      },
      {
        code: 'MLG-BLM-002',
        species: 'Mimusops elengi',
        commonName: 'Tanjung',
        kecamatan: 'Blimbing',
        address: 'Jl. LA Sucipto (Trotoar Utara)',
        lat: -7.9438,
        lng: 112.6558,
        condition: 'Sehat',
        heightMeters: 9.8,
        diameterCm: 42,
        lastInspectedAt: '2026-10-03',
        maintenanceHistory: [
          { date: '2026-10-03', action: 'Perawatan Rutin', notes: 'Pembersihan gulma di sekitar batang.' },
        ],
      },
      {
        code: 'MLG-BLM-003',
        species: 'Pterocarpus indicus',
        commonName: 'Angsana',
        kecamatan: 'Blimbing',
        address: 'Jl. Raden Intan (Dekat Perlintasan Arjosari)',
        lat: -7.9369,
        lng: 112.6481,
        condition: 'Berisiko',
        heightMeters: 15.6,
        diameterCm: 71,
        lastInspectedAt: '2026-11-21',
        maintenanceHistory: [
          { date: '2026-11-21', action: 'Pemeriksaan Akar', notes: 'Akar permukaan mengangkat paving trotoar di sisi kiri.' },
        ],
      },
      {
        code: 'MLG-BLM-004',
        species: 'Swietenia mahagoni',
        commonName: 'Mahoni',
        kecamatan: 'Blimbing',
        address: 'Jl. Sulfat (Kawasan Taman Sulfat)',
        lat: -7.9577,
        lng: 112.6531,
        condition: 'Sehat',
        heightMeters: 13.5,
        diameterCm: 55,
        lastInspectedAt: '2026-09-18',
        maintenanceHistory: [
          { date: '2026-09-18', action: 'Inspeksi Berkala', notes: 'Kondisi tajuk sehat dan simetris.' },
        ],
      },
      {
        code: 'MLG-KDK-001',
        species: 'Samanea saman',
        commonName: 'Trembesi',
        kecamatan: 'Kedungkandang',
        address: 'Jl. Danau Toba, Sawojajar (Taman Sekitar Bundaran)',
        lat: -7.9776,
        lng: 112.6594,
        condition: 'Sehat',
        heightMeters: 16.8,
        diameterCm: 79,
        lastInspectedAt: '2026-10-22',
        maintenanceHistory: [
          { date: '2026-10-22', action: 'Pemangkasan Preventif', notes: 'Penjarangan cabang bagian dalam menghadapi musim hujan.' },
        ],
      },
      {
        code: 'MLG-KDK-002',
        species: 'Pterocarpus indicus',
        commonName: 'Angsana',
        kecamatan: 'Kedungkandang',
        address: 'Jl. Mayjen Sungkono (Dekat GOR Ken Arok)',
        lat: -8.0155,
        lng: 112.6462,
        condition: 'Perlu Pemangkasan',
        heightMeters: 14.1,
        diameterCm: 62,
        lastInspectedAt: '2026-11-08',
        maintenanceHistory: [
          { date: '2026-11-08', action: 'Inspeksi Berkala', notes: 'Dahan rendah mengganggu pandangan papan penunjuk arah.' },
        ],
      },
      {
        code: 'MLG-KDK-003',
        species: 'Albizia saman',
        commonName: 'Trembesi Muda',
        kecamatan: 'Kedungkandang',
        address: 'Jl. Ki Ageng Gribig (Dekat Taman Velodrome)',
        lat: -7.9896,
        lng: 112.6627,
        condition: 'Berisiko',
        heightMeters: 12.6,
        diameterCm: 51,
        lastInspectedAt: '2026-11-23',
        maintenanceHistory: [
          { date: '2026-11-23', action: 'Observasi Lapangan', notes: 'Ditemukan dahan retak di ketinggian 6 meter.' },
        ],
      },
      {
        code: 'MLG-SKN-001',
        species: 'Swietenia mahagoni',
        commonName: 'Mahoni',
        kecamatan: 'Sukun',
        address: 'Jl. S. Supriadi (Depan Koridor Pertokoan Sukun)',
        lat: -8.0014,
        lng: 112.6178,
        condition: 'Sehat',
        heightMeters: 15.0,
        diameterCm: 66,
        lastInspectedAt: '2026-10-16',
        maintenanceHistory: [
          { date: '2026-10-16', action: 'Inspeksi Berkala', notes: 'Kondisi stabil, bebas hama.' },
        ],
      },
      {
        code: 'MLG-SKN-002',
        species: 'Delonix regia',
        commonName: 'Flamboyan',
        kecamatan: 'Sukun',
        address: 'Jl. Raya Langsep (Sisi Timur)',
        lat: -7.9869,
        lng: 112.6143,
        condition: 'Perlu Pemangkasan',
        heightMeters: 11.9,
        diameterCm: 50,
        lastInspectedAt: '2026-11-12',
        maintenanceHistory: [
          { date: '2026-11-12', action: 'Inspeksi Berkala', notes: 'Perlu penyeimbangan tajuk sisi selatan.' },
        ],
      },
      {
        code: 'MLG-SKN-003',
        species: 'Pterocarpus indicus',
        commonName: 'Angsana',
        kecamatan: 'Sukun',
        address: 'Jl. Klayatan Gang III (Dekat Ruang Terbuka Hijau)',
        lat: -8.0085,
        lng: 112.6119,
        condition: 'Berisiko',
        heightMeters: 14.4,
        diameterCm: 63,
        lastInspectedAt: '2026-11-24',
        maintenanceHistory: [
          { date: '2026-11-24', action: 'Catatan Inspeksi', notes: 'Pangkal batang terkelupas dan mulai condong ke arah bahu jalan.' },
        ],
      },
    ];

    const insertTree = db.prepare(`
      INSERT INTO trees (
        code, species, common_name, kecamatan, address, lat, lng,
        condition, height_meters, diameter_cm, last_inspected_at, maintenance_history
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const t of trees) {
      insertTree.run(
        t.code,
        t.species,
        t.commonName,
        t.kecamatan,
        t.address,
        t.lat,
        t.lng,
        t.condition,
        t.heightMeters,
        t.diameterCm,
        t.lastInspectedAt,
        JSON.stringify(t.maintenanceHistory)
      );
    }
  }

  const reportCountRow = db.prepare('SELECT COUNT(*) as cnt FROM reports').get() as { cnt: number };
  if (reportCountRow.cnt === 0) {
    const sample1Name = 'sample-condong-bandung.png';
    const sample2Name = 'sample-dahan-tugu.png';
    const sample1Path = path.join(UPLOADS_DIR, sample1Name);
    const sample2Path = path.join(UPLOADS_DIR, sample2Name);

    if (!fs.existsSync(sample1Path)) {
      const buf1 = createSamplePngBuffer([226, 232, 224], [34, 84, 52]);
      fs.writeFileSync(sample1Path, buf1);
    }
    if (!fs.existsSync(sample2Path)) {
      const buf2 = createSamplePngBuffer([234, 230, 220], [161, 98, 7]);
      fs.writeFileSync(sample2Path, buf2);
    }

    const insertReport = db.prepare(`
      INSERT INTO reports (
        ticket_code, client_submission_id, lat, lng, kecamatan, address_landmark,
        tree_id, tree_code, hazard_category, description, reporter_name, reporter_contact,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPhoto = db.prepare(`
      INSERT INTO report_photos (report_id, filename, mime_type, size_bytes, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertHistory = db.prepare(`
      INSERT INTO report_status_history (report_id, status, note, changed_at)
      VALUES (?, ?, ?, ?)
    `);

    const r1 = insertReport.run(
      'KPOP-MLG-2026-0101',
      'seed-0101',
      -7.9632,
      112.6229,
      'Klojen',
      'Jl. Bandung depan gerbang sekolah, sisi selatan trotoar',
      3,
      'MLG-KLJ-003',
      'Batang Lapuk / Keropos',
      'Pangkal batang terlihat berlubang cukup dalam dan sedikit miring ke arah jalan.',
      'Warga Klojen',
      '081200000001',
      'Diverifikasi',
      '2026-11-26T08:15:00.000Z',
      '2026-11-27T02:30:00.000Z'
    );
    const r1Id = Number(r1.lastInsertRowid);
    insertPhoto.run(r1Id, sample1Name, 'image/png', fs.statSync(sample1Path).size, '2026-11-26T08:15:00.000Z');
    insertHistory.run(r1Id, 'Diterima', 'Laporan masuk dan tercatat di sistem Bidang RTH — DLH Kota Malang.', '2026-11-26T08:15:00.000Z');
    insertHistory.run(r1Id, 'Diverifikasi', 'Tim survei RTH telah memverifikasi kondisi batang lapuk di lokasi; masuk jadwal peremajaan dan pemangkasan pengaman.', '2026-11-27T02:30:00.000Z');

    const r2 = insertReport.run(
      'KPOP-MLG-2026-0102',
      'seed-0102',
      -7.9773,
      112.6335,
      'Klojen',
      'Jl. Tugu dekat simpang utara Balai Kota',
      2,
      'MLG-KLJ-002',
      'Dahan Patah / Menggantung',
      'Dahan ukuran sedang menggantung di atas lajur kiri setelah hujan angin sore.',
      'Sari',
      '081200000002',
      'Ditangani',
      '2026-11-24T10:05:00.000Z',
      '2026-11-25T04:45:00.000Z'
    );
    const r2Id = Number(r2.lastInsertRowid);
    insertPhoto.run(r2Id, sample2Name, 'image/png', fs.statSync(sample2Path).size, '2026-11-24T10:05:00.000Z');
    insertHistory.run(r2Id, 'Diterima', 'Laporan masuk dan tercatat di sistem Bidang RTH — DLH Kota Malang.', '2026-11-24T10:05:00.000Z');
    insertHistory.run(r2Id, 'Diverifikasi', 'Diverifikasi sebagai prioritas keselamatan pengguna jalan.', '2026-11-24T13:20:00.000Z');
    insertHistory.run(r2Id, 'Ditangani', 'Dahan patah telah dipangkas dan dibersihkan oleh tim pemeliharaan RTH DLH Kota Malang.', '2026-11-25T04:45:00.000Z');
  }
}

seedDatabase();
