import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { PublicReport, ReportStatus } from '../types';
import { formatIndonesianDateTime } from '../utils/malangGeo';

interface TrackReportPageProps {
  initialTicketCode?: string | null;
}

const STAGES: Array<{
  key: ReportStatus;
  title: string;
  subtitle: string;
  icon: typeof CheckCircle2;
}> = [
  {
    key: 'Diterima',
    title: '01. Diterima',
    subtitle: 'Laporan tercatat masuk di sistem Bidang RTH — DLH Kota Malang.',
    icon: CheckCircle2,
  },
  {
    key: 'Diverifikasi',
    title: '02. Diverifikasi',
    subtitle: 'Petugas DLH memeriksa laporan dan mengevaluasi kondisi lapangan.',
    icon: ClipboardCheck,
  },
  {
    key: 'Ditangani',
    title: '03. Ditangani',
    subtitle: 'Tim lapangan Bidang RTH telah menyelesaikan penanganan pohon.',
    icon: Wrench,
  },
];

const STATUS_INDEX: Record<ReportStatus, number> = {
  Diterima: 0,
  Diverifikasi: 1,
  Ditangani: 2,
};

export function TrackReportPage({ initialTicketCode }: TrackReportPageProps) {
  const [ticketInput, setTicketInput] = useState(initialTicketCode ?? '');
  const [report, setReport] = useState<PublicReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError('Masukkan Kode Tiket terlebih dahulu.');
      setReport(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as PublicReport & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Laporan tidak ditemukan.');
      }
      setReport(data);
    } catch (err: unknown) {
      setReport(null);
      setError(err instanceof Error ? err.message : 'Gagal memuat status laporan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTicketCode) {
      setTicketInput(initialTicketCode);
      void fetchReport(initialTicketCode);
    }
  }, [initialTicketCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchReport(ticketInput);
  };

  const handleTrySample = (sampleCode: string) => {
    setTicketInput(sampleCode);
    void fetchReport(sampleCode);
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 py-8 sm:px-6 space-y-8">
      {/* Header & Search */}
      <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#4A594E]">
            Pemantauan Tindak Lanjut · Bidang RTH DLH Kota Malang
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#132018] sm:text-3xl">
            Lacak Status Laporan
          </h1>
          <p className="text-sm text-[#4A594E]">
            Masukkan Kode Tiket yang Anda terima saat pengiriman laporan untuk memantau perkembangan penanganan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="track-ticket-input" className="sr-only">
            Kode Tiket Laporan
          </label>
          <input
            id="track-ticket-input"
            type="text"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value)}
            placeholder="Contoh: KPOP-MLG-2026-0101"
            className="min-h-[46px] flex-1 rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-4 py-2.5 font-mono-tabular text-sm uppercase text-[#132018] placeholder:normal-case placeholder:font-sans placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Mencari...' : 'Lacak Laporan'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#68776C]">
          <span>Contoh kode tiket aktif:</span>
          <button
            type="button"
            onClick={() => handleTrySample('KPOP-MLG-2026-0101')}
            className="font-mono-tabular font-medium text-[#14532D] underline hover:text-[#166534] cursor-pointer"
          >
            KPOP-MLG-2026-0101
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => handleTrySample('KPOP-MLG-2026-0102')}
            className="font-mono-tabular font-medium text-[#14532D] underline hover:text-[#166534] cursor-pointer"
          >
            KPOP-MLG-2026-0102
          </button>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Kode Tiket Tidak Ditemukan</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Result Card */}
      {report && (
        <div className="space-y-6">
          {/* Sequential Status Progress (FR-06, NFR-06) */}
          <section
            aria-label="Tahapan status laporan"
            className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-6"
          >
            <div className="flex flex-col gap-3 border-b border-[#DDE3DA] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-[#68776C]">Kode Tiket</p>
                <h2 className="font-mono-tabular text-xl font-bold text-[#132018]">
                  {report.ticketCode}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Status Terkini: {report.status}</span>
              </div>
            </div>

            <ol className="space-y-4">
              {STAGES.map((stage, idx) => {
                const currentIdx = STATUS_INDEX[report.status];
                const isDone = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                const historyItem = report.statusHistory.find((h) => h.status === stage.key);
                const Icon = stage.icon;

                return (
                  <li
                    key={stage.key}
                    className={`rounded-xl border p-4 transition-colors ${
                      isDone
                        ? 'border-[#BBF7D0] bg-[#F0FDF4]/60'
                        : 'border-[#DDE3DA] bg-[#F7F8F5]'
                    }`}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            isDone
                              ? 'border-[#14532D] bg-[#14532D] text-white'
                              : 'border-[#DDE3DA] bg-white text-[#68776C]'
                          }`}
                        >
                          {isDone ? (
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Clock className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-[#132018]">
                              {stage.title}
                            </h3>
                            <span className="text-xs font-medium text-[#4A594E]">
                              · {isCurrent ? 'Tahap Aktif' : isDone ? 'Selesai' : 'Menunggu Tahap Sebelumnya'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#4A594E]">
                            {historyItem ? historyItem.note : stage.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="pl-11 sm:pl-0 sm:text-right shrink-0">
                        {historyItem ? (
                          <span className="font-mono-tabular text-xs font-medium text-[#132018]">
                            {formatIndonesianDateTime(historyItem.changedAt)}
                          </span>
                        ) : (
                          <span className="text-xs text-[#68776C]">Belum tercatat</span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Read-only enforcement note (FR-06, Business Rule #6) */}
            <div className="flex items-start gap-2.5 rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] p-3.5 text-xs text-[#4A594E]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#68776C]" aria-hidden="true" />
              <span>
                Status laporan bersifat baca-saja bagi pelapor dan hanya dapat diperbarui secara berurutan oleh petugas resmi Bidang RTH — DLH Kota Malang.
              </span>
            </div>
          </section>

          {/* Public Report Detail (No Reporter Name/Contact!) */}
          <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#132018] border-b border-[#DDE3DA] pb-3">
              Ringkasan Laporan Publik
            </h2>

            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#68776C]">Instansi Penerima</dt>
                <dd className="mt-0.5 font-medium text-[#132018]">{report.recipient}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#68776C]">Waktu Laporan Masuk</dt>
                <dd className="mt-0.5 font-mono-tabular text-[#132018]">
                  {formatIndonesianDateTime(report.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#68776C]">Kategori Bahaya</dt>
                <dd className="mt-0.5 font-semibold text-[#132018]">{report.hazardCategory}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#68776C]">Wilayah & Koordinat</dt>
                <dd className="mt-0.5 text-[#132018]">
                  Kec. {report.kecamatan}{' '}
                  <span className="font-mono-tabular text-xs text-[#68776C]">
                    ({report.lat.toFixed(5)}, {report.lng.toFixed(5)})
                  </span>
                </dd>
              </div>
              {report.addressLandmark && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#68776C]">Alamat / Patokan Lokasi</dt>
                  <dd className="mt-0.5 text-[#132018]">{report.addressLandmark}</dd>
                </div>
              )}
              {report.description && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#68776C]">Deskripsi Kondisi</dt>
                  <dd className="mt-0.5 text-[#4A594E]">{report.description}</dd>
                </div>
              )}
            </dl>

            {report.photos.length > 0 && (
              <div className="space-y-2 border-t border-[#DDE3DA] pt-4">
                <p className="text-xs font-medium text-[#68776C]">Foto Kondisi Lapangan</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {report.photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="aspect-[4/3] overflow-hidden rounded-lg border border-[#DDE3DA] bg-[#EEF1EC]"
                    >
                      <img
                        src={photo.url}
                        alt={`Foto kondisi pohon laporan ${report.ticketCode} (${idx + 1})`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
