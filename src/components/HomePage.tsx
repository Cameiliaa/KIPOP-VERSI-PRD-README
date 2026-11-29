import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Trees,
} from 'lucide-react';
import type { PageView, PublicStats } from '../types';

interface HomePageProps {
  stats: PublicStats | null;
  onNavigate: (page: PageView) => void;
  onQuickTrack: (ticketCode: string) => void;
}

export function HomePage({ stats, onNavigate, onQuickTrack }: HomePageProps) {
  const [ticketInput, setTicketInput] = useState('');

  const handleTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = ticketInput.trim().toUpperCase();
    if (!cleaned) {
      onNavigate('track');
      return;
    }
    onQuickTrack(cleaned);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12 space-y-14">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#4A594E]">
              Bidang Ruang Terbuka Hijau (RTH) · Dinas Lingkungan Hidup Kota Malang
            </p>
            <h1
              className="font-display text-3xl font-bold tracking-tight text-[#132018] sm:text-5xl lg:text-[3.1rem] lg:leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              Laporkan pohon berisiko di Kota Malang secara langsung dan terpantau.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#4A594E] sm:text-lg">
              Temukan pohon condong, dahan patah, atau batang lapuk di sekitar Anda? Kirim laporan lengkap dengan titik lokasi dan foto langsung ke Bidang RTH — DLH Kota Malang tanpa formulir eksternal dan tanpa perlu membuat akun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#14532D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Laporkan Pohon</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#DDE3DA] bg-white px-5 py-3 text-sm font-semibold text-[#132018] hover:bg-[#EEF1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trees className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>Peta Pohon</span>
            </button>
          </div>
        </div>

        {/* Visual Right Column: Custom Architectural Cartography Illustration */}
        <div className="lg:col-span-5">
          <div className="flex h-full flex-col justify-between rounded-xl border border-[#DDE3DA] bg-white p-6">
            <div className="space-y-2 border-b border-[#DDE3DA] pb-4">
              <div className="flex items-center justify-between text-xs text-[#68776C]">
                <span>Penerima Pengaduan Resmi</span>
                <span className="font-mono-tabular">Kota Malang</span>
              </div>
              <p className="font-display text-lg font-semibold text-[#132018]">
                Bidang RTH — DLH Kota Malang
              </p>
            </div>

            {/* Clean inline botanical-civic map schematic */}
            <div className="my-5 overflow-hidden rounded-lg border border-[#DDE3DA] bg-[#EEF1EC] p-4">
              <svg
                viewBox="0 0 360 190"
                className="w-full h-auto"
                role="img"
                aria-label="Ilustrasi peta wilayah pemantauan pohon Kota Malang"
              >
                <rect width="360" height="190" fill="#EEF1EC" />
                {/* Subtle street grid */}
                <path
                  d="M20 45 H340 M20 95 H340 M20 145 H340 M75 15 V175 M175 15 V175 M275 15 V175"
                  stroke="#DDE3DA"
                  strokeWidth="1.5"
                />
                {/* Arterial road highlight */}
                <path
                  d="M30 155 C95 130, 165 85, 325 38"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                {/* Kota Malang municipal perimeter */}
                <polygon
                  points="95,22 250,20 318,75 298,155 182,172 68,148 56,74"
                  fill="#14532D"
                  fillOpacity="0.06"
                  stroke="#14532D"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                {/* Tree canopy nodes */}
                <circle cx="112" cy="78" r="7" fill="#14532D" />
                <circle cx="222" cy="54" r="7" fill="#14532D" />
                <circle cx="256" cy="118" r="7" fill="#14532D" />
                <circle cx="138" cy="134" r="7" fill="#14532D" />
                {/* Highlighted risk pin */}
                <g transform="translate(178, 88)">
                  <circle cx="0" cy="0" r="18" fill="#B45309" fillOpacity="0.16" />
                  <circle cx="0" cy="0" r="9" fill="#B45309" stroke="#FFFFFF" strokeWidth="2.5" />
                </g>
              </svg>
            </div>

            <div className="space-y-3 text-sm text-[#4A594E]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>Setiap laporan mendapat Kode Tiket unik sebagai tanda terima resmi.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>Progres ditangani transparan: Diterima → Diverifikasi → Ditangani.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Operational Metrics + Quick Track Strip */}
      <section className="grid grid-cols-1 gap-6 rounded-xl border border-[#DDE3DA] bg-white p-6 lg:grid-cols-12 lg:items-center">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-7">
          <div>
            <p className="text-xs text-[#68776C]">Pohon Terdata</p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#132018]">
              {stats ? stats.totalTrees : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#68776C]">Wilayah Layanan</p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#132018]">
              {stats ? `${stats.kecamatanCount} Kec.` : '5 Kec.'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#68776C]">Laporan Masuk</p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#132018]">
              {stats ? stats.totalReports : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#68776C]">Telah Ditindaklanjuti</p>
            <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#14532D]">
              {stats ? stats.verifiedOrHandledReports : '—'}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleTrackSubmit}
          className="flex flex-col gap-2 border-t border-[#DDE3DA] pt-5 sm:flex-row lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0"
        >
          <label htmlFor="home-ticket-search" className="sr-only">
            Masukkan Kode Tiket untuk melacak laporan
          </label>
          <input
            id="home-ticket-search"
            type="text"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value)}
            placeholder="Masukkan Kode Tiket (mis. KPOP-MLG-2026-0101)"
            className="min-h-[44px] flex-1 rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DDE3DA] bg-[#EEF1EC] px-4 py-2 text-sm font-semibold text-[#132018] hover:bg-[#DDE3DA]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Lacak Laporan</span>
          </button>
        </form>
      </section>

      {/* Editorial 3-Step Workflow Section */}
      <section className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#DDE3DA] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#132018]">
              Alur Pelaporan Terintegrasi
            </h2>
            <p className="mt-1 text-sm text-[#4A594E]">
              Seluruh proses dilakukan di situs resmi K-POP DLH Kota Malang dalam tiga langkah sederhana.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="text-sm font-semibold text-[#14532D] hover:underline text-left cursor-pointer"
          >
            Mulai buat laporan →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <article className="flex flex-col justify-between rounded-xl border border-[#DDE3DA] bg-white p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#68776C]">
                <span className="font-mono-tabular font-semibold text-[#14532D]">01</span>
                <MapPin className="h-4 w-4 text-[#4A594E]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#132018]">
                Tandai Lokasi di Kota Malang
              </h3>
              <p className="text-sm leading-relaxed text-[#4A594E]">
                Gunakan GPS perangkat atau geser pin langsung pada peta Kota Malang. Anda juga dapat memilih titik pohon dari halaman Peta Pohon.
              </p>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-xl border border-[#DDE3DA] bg-white p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#68776C]">
                <span className="font-mono-tabular font-semibold text-[#14532D]">02</span>
                <Camera className="h-4 w-4 text-[#4A594E]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#132018]">
                Pilih Kategori Bahaya & Unggah Foto
              </h3>
              <p className="text-sm leading-relaxed text-[#4A594E]">
                Tentukan jenis risiko (condong, dahan patah, batang lapuk, atau akar terangkat) dan lampirkan 1–3 foto kondisi di lapangan.
              </p>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-xl border border-[#DDE3DA] bg-white p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#68776C]">
                <span className="font-mono-tabular font-semibold text-[#14532D]">03</span>
                <ShieldCheck className="h-4 w-4 text-[#4A594E]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#132018]">
                Terima Kode Tiket & Pantau Progres
              </h3>
              <p className="text-sm leading-relaxed text-[#4A594E]">
                Laporan langsung tercatat untuk Bidang RTH — DLH Kota Malang. Simpan Kode Tiket untuk melacak tahap verifikasi hingga penanganan.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Clear Menu Separation Notice (FR-08) */}
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-[#DDE3DA] bg-[#EEF1EC] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-display text-lg font-semibold text-[#132018]">
            Mencari Program Kerja Sama Afiliasi Pohon?
          </h2>
          <p className="text-sm leading-relaxed text-[#4A594E]">
            Menu Afiliasi Pohon diperuntukkan khusus bagi organisasi, komunitas, atau institusi yang ingin bermitra dalam pemeliharaan RTH Kota Malang—terpisah dari layanan pengaduan pohon berisiko warga.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#DDE3DA] bg-white px-5 py-2.5 text-sm font-semibold text-[#132018] hover:bg-[#F7F8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Lihat Tentang & Kemitraan
        </button>
      </section>
    </div>
  );
}
