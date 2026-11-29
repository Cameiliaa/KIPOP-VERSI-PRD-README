import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { PageView, PublicReport } from '../types';
import { formatIndonesianDateTime } from '../utils/malangGeo';

interface ConfirmationPageProps {
  report: PublicReport;
  onTrackTicket: (ticketCode: string) => void;
  onNavigate: (page: PageView) => void;
}

export function ConfirmationPage({
  report,
  onTrackTicket,
  onNavigate,
}: ConfirmationPageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report.ticketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-[820px] px-4 py-10 sm:px-6 space-y-6">
      {/* Receipt Banner */}
      <section className="rounded-xl border border-[#BBF7D0] bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#14532D] border border-[#BBF7D0]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#14532D]">
              Laporan Berhasil Dikirim · Status: {report.status}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#132018] sm:text-3xl">
              Tanda Terima Laporan Pohon Berisiko
            </h1>
            <p className="text-sm text-[#4A594E]">
              Laporan Anda telah diterima secara resmi oleh{' '}
              <span className="font-semibold text-[#132018]">{report.recipient}</span>. Simpan Kode Tiket berikut untuk memantau perkembangan penanganan.
            </p>
          </div>
        </div>

        {/* Ticket Code Box */}
        <div className="flex flex-col gap-4 rounded-xl border border-[#DDE3DA] bg-[#EEF1EC] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#4A594E]">Kode Tiket Laporan Anda</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold tracking-tight text-[#132018] sm:text-3xl">
              {report.ticketCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DDE3DA] bg-white px-4 py-2.5 text-sm font-semibold text-[#132018] hover:bg-[#F7F8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                <span className="text-[#14532D]">Kode Tiket Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Kode Tiket</span>
              </>
            )}
          </button>
        </div>

        {/* Summary Details */}
        <dl className="grid grid-cols-1 gap-4 border-t border-[#DDE3DA] pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#68776C]">Instansi Penerima</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#132018]">
              <ShieldCheck className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>{report.recipient}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#68776C]">Waktu Pengiriman</dt>
            <dd className="mt-0.5 font-mono-tabular text-[#132018]">
              {formatIndonesianDateTime(report.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#68776C]">Kategori Bahaya</dt>
            <dd className="mt-0.5 font-medium text-[#132018]">{report.hazardCategory}</dd>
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

        {/* Uploaded Photos */}
        {report.photos.length > 0 && (
          <div className="space-y-2 border-t border-[#DDE3DA] pt-5">
            <p className="text-xs font-medium text-[#68776C]">
              Lampiran Foto ({report.photos.length})
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {report.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="aspect-[4/3] overflow-hidden rounded-lg border border-[#DDE3DA] bg-[#EEF1EC]"
                >
                  <img
                    src={photo.url}
                    alt={`Foto laporan ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next actions */}
        <div className="flex flex-col gap-3 border-t border-[#DDE3DA] pt-5 sm:flex-row">
          <button
            type="button"
            onClick={() => onTrackTicket(report.ticketCode)}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Lacak Status Laporan Ini</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#DDE3DA] bg-white px-5 py-3 text-sm font-semibold text-[#132018] hover:bg-[#F7F8F5] transition-colors cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </section>
    </div>
  );
}
