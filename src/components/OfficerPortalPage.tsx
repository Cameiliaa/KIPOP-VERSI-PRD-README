import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  LogOut,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { OfficerReport, ReportStatus } from '../types';
import { formatIndonesianDateTime } from '../utils/malangGeo';

interface AuthStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
}

function getNextStatus(current: ReportStatus): ReportStatus | null {
  if (current === 'Diterima') return 'Diverifikasi';
  if (current === 'Diverifikasi') return 'Ditangani';
  return null;
}

export function OfficerPortalPage() {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [reports, setReports] = useState<OfficerReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [notesByTicket, setNotesByTicket] = useState<Record<string, string>>({});
  const [updatingTicket, setUpdatingTicket] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/officer/auth-status')
      .then((res) => res.json() as Promise<AuthStatusResponse>)
      .then((data) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configured: false, source: 'unclaimed' }));
  }, []);

  const loadReports = async (bearerToken: string) => {
    setLoadingReports(true);
    try {
      const res = await fetch('/api/officer/reports', {
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = (await res.json()) as OfficerReport[];
      setReports(data);
    } catch {
      setActionError('Gagal memuat daftar laporan.');
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    if (token) {
      void loadReports(token);
    }
  }, [token]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    const endpoint =
      authStatus?.source === 'unclaimed' ? '/api/officer/claim' : '/api/officer/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Autentikasi gagal.');
      }
      setToken(data.token);
      setPasscode('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk ke Portal Petugas.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdvanceStatus = async (report: OfficerReport) => {
    if (!token) return;
    const nextStatus = getNextStatus(report.status);
    if (!nextStatus) return;

    setUpdatingTicket(report.ticketCode);
    setActionError(null);
    setActionMessage(null);

    try {
      const res = await fetch(
        `/api/officer/reports/${encodeURIComponent(report.ticketCode)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            nextStatus,
            note: notesByTicket[report.ticketCode] || '',
          }),
        }
      );

      const data = (await res.json()) as OfficerReport & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui status.');
      }

      setReports((prev) =>
        prev.map((item) => (item.ticketCode === report.ticketCode ? data : item))
      );
      setNotesByTicket((prev) => ({ ...prev, [report.ticketCode]: '' }));
      setActionMessage(`Status ${report.ticketCode} berhasil diperbarui ke "${nextStatus}".`);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal memperbarui status laporan.');
    } finally {
      setUpdatingTicket(null);
    }
  };

  if (!token) {
    const isUnclaimed = authStatus?.source === 'unclaimed';

    return (
      <div className="mx-auto max-w-[480px] px-4 py-12 sm:px-6">
        <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#14532D]">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Bidang RTH — DLH Kota Malang</span>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#132018]">
              {isUnclaimed ? 'Tetapkan Passcode Petugas' : 'Portal Pembaruan Status Petugas'}
            </h1>
            <p className="text-sm leading-relaxed text-[#4A594E]">
              {isUnclaimed
                ? 'Belum ada passcode petugas yang ditetapkan di server. Buat passcode awal (minimal 6 karakter) untuk mengaktifkan pembaruan status laporan.'
                : 'Masukkan passcode petugas Bidang RTH DLH Kota Malang untuk memverifikasi dan memperbarui status laporan warga.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="officer-passcode" className="block text-sm font-medium text-[#132018]">
                Passcode Petugas
              </label>
              <input
                id="officer-passcode"
                type="password"
                required
                minLength={isUnclaimed ? 6 : 1}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={isUnclaimed ? 'Minimal 6 karakter' : 'Masukkan passcode petugas'}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2 text-sm text-[#132018] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="flex min-h-[46px] w-full items-center justify-center rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {authLoading
                ? 'Memproses...'
                : isUnclaimed
                ? 'Simpan Passcode & Masuk'
                : 'Masuk Portal Petugas'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 border-b border-[#DDE3DA] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#14532D]">
            Portal Pembaruan Status · Bidang RTH DLH Kota Malang
          </p>
          <h1 className="font-display text-2xl font-bold text-[#132018]">
            Pembaruan Status Tindak Lanjut Laporan
          </h1>
          <p className="text-sm text-[#4A594E]">
            Status hanya dapat dimajukan secara berurutan: Diterima → Diverifikasi → Ditangani.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setToken(null)}
          className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg border border-[#DDE3DA] bg-white px-4 py-2 text-xs font-semibold text-[#132018] hover:bg-[#F7F8F5] cursor-pointer sm:self-center"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar Sesi Petugas</span>
        </button>
      </div>

      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#14532D]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionMessage}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {loadingReports ? (
        <p className="text-sm text-[#4A594E]">Memuat daftar laporan masuk...</p>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-[#DDE3DA] bg-white p-8 text-center text-sm text-[#4A594E]">
          Belum ada laporan yang masuk.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const nextStatus = getNextStatus(report.status);
            return (
              <article
                key={report.ticketCode}
                className="rounded-xl border border-[#DDE3DA] bg-white p-5 space-y-4"
              >
                <div className="flex flex-col gap-2 border-b border-[#DDE3DA] pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#68776C]">
                    <span className="font-mono-tabular text-sm font-bold text-[#132018]">
                      {report.ticketCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Kec. {report.kecamatan}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {formatIndonesianDateTime(report.createdAt)}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                    {report.status === 'Ditangani' ? (
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : report.status === 'Diverifikasi' ? (
                      <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Status: {report.status}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="md:col-span-7 space-y-2 text-sm">
                    <p className="font-semibold text-[#132018]">{report.hazardCategory}</p>
                    {report.addressLandmark && (
                      <p className="text-xs text-[#4A594E]">Lokasi: {report.addressLandmark}</p>
                    )}
                    {report.description && (
                      <p className="text-xs leading-relaxed text-[#4A594E]">{report.description}</p>
                    )}
                    <p className="font-mono-tabular text-xs text-[#68776C]">
                      Koordinat: {report.lat.toFixed(5)}, {report.lng.toFixed(5)}
                    </p>
                  </div>

                  <div className="md:col-span-5 flex flex-col justify-between gap-3 rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] p-3.5">
                    {nextStatus ? (
                      <>
                        <div>
                          <label
                            htmlFor={`note-${report.ticketCode}`}
                            className="block text-xs font-medium text-[#132018]"
                          >
                            Catatan Tahap {nextStatus} (Opsional)
                          </label>
                          <input
                            id={`note-${report.ticketCode}`}
                            type="text"
                            maxLength={400}
                            value={notesByTicket[report.ticketCode] ?? ''}
                            onChange={(e) =>
                              setNotesByTicket((prev) => ({
                                ...prev,
                                [report.ticketCode]: e.target.value,
                              }))
                            }
                            placeholder={`Catatan untuk tahap ${nextStatus}...`}
                            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DDE3DA] bg-white px-3 py-1.5 text-xs text-[#132018] focus:border-[#14532D] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={updatingTicket === report.ticketCode}
                          onClick={() => handleAdvanceStatus(report)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          <span>
                            {updatingTicket === report.ticketCode
                              ? 'Memperbarui...'
                              : `Lanjutkan ke ${nextStatus}`}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Laporan telah selesai pada tahap akhir (Ditangani).</span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
