import { AlertTriangle, ArrowRight, Building2, Handshake, Trees } from 'lucide-react';
import type { PageView } from '../types';

interface AboutPartnershipPageProps {
  onNavigate: (page: PageView) => void;
}

export function AboutPartnershipPage({ onNavigate }: AboutPartnershipPageProps) {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 space-y-10">
      {/* Section Header */}
      <section className="space-y-3 border-b border-[#DDE3DA] pb-6">
        <p className="text-xs font-medium text-[#4A594E]">
          Tentang K-POP & Program Kemitraan · DLH Kota Malang
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#132018] sm:text-4xl">
          Tentang K-POP & Afiliasi Pohon
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[#4A594E]">
          K-POP (Pemetaan dan Pengelolaan Pohon Kota Malang) dikelola oleh Bidang Ruang Terbuka Hijau (RTH) Dinas Lingkungan Hidup Kota Malang untuk menjaga keselamatan warga dan kelestarian ruang hijau perkotaan.
        </p>
      </section>

      {/* Clear Distinction Box (FR-08, US-08) */}
      <section className="flex flex-col gap-5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#92400E]">
              Ingin Melaporkan Pohon Berisiko atau Tumbang?
            </h2>
            <p className="text-sm leading-relaxed text-[#92400E]">
              Halaman Afiliasi Pohon di bawah ini ditujukan khusus untuk kerja sama kelembagaan/organisasi. Untuk pengaduan warga mengenai pohon miring, dahan patah, atau batang lapuk, gunakan layanan terpadu Laporkan Pohon agar langsung mendapatkan Kode Tiket.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Laporkan Pohon</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* Afiliasi Pohon Program Description (FR-08) */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-[#14532D]">
            <Handshake className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#132018]">
              Program Kemitraan Afiliasi Pohon
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#4A594E]">
            Afiliasi Pohon adalah skema kolaborasi resmi antara Dinas Lingkungan Hidup Kota Malang dengan lembaga pendidikan, komunitas lingkungan, dan badan usaha untuk berpartisipasi dalam penanaman pohon baru, adopsi jalur hijau, serta pemeliharaan Ruang Terbuka Hijau (RTH) di wilayah Kota Malang.
          </p>
          <div className="space-y-3 border-t border-[#DDE3DA] pt-4 text-sm">
            <h3 className="font-semibold text-[#132018]">Ruang Lingkup Kerja Sama Organisasi:</h3>
            <ul className="space-y-2 text-[#4A594E]">
              <li className="flex items-start gap-2">
                <Trees className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>Adopsi dan pemeliharaan berkala koridor pohon jalan atau taman kota.</span>
              </li>
              <li className="flex items-start gap-2">
                <Trees className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>Program penanaman pohon pelindung dan peremajaan vegetasi kota bersama Bidang RTH.</span>
              </li>
              <li className="flex items-start gap-2">
                <Trees className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>Riset inventarisasi keanekaragaman hayati dan kesehatan pohon bersama perguruan tinggi.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="md:col-span-5 rounded-xl border border-[#DDE3DA] bg-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#14532D]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#132018]">
                Kontak Kemitraan Resmi
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#4A594E]">
              Pengajuan kemitraan Afiliasi Pohon dilakukan melalui surat permohonan resmi dan koordinasi langsung dengan Bidang RTH — Dinas Lingkungan Hidup Kota Malang.
            </p>
            <dl className="space-y-3 border-t border-[#DDE3DA] pt-4 text-sm">
              <div>
                <dt className="text-xs text-[#68776C]">Unit Pengelola</dt>
                <dd className="font-medium text-[#132018]">Bidang Ruang Terbuka Hijau (RTH) · DLH Kota Malang</dd>
              </div>
              <div>
                <dt className="text-xs text-[#68776C]">Alamat Kantor</dt>
                <dd className="text-[#4A594E]">Jl. Bingkil No. 1, Ciptomulyo, Kec. Sukun, Kota Malang 65148</dd>
              </div>
              <div>
                <dt className="text-xs text-[#68776C]">Jam Pelayanan Kantor</dt>
                <dd className="font-mono-tabular text-xs text-[#4A594E]">Senin–Jumat, 08.00–15.30 WIB</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-4 py-2.5 text-sm font-semibold text-[#132018] hover:bg-[#EEF1EC] transition-colors cursor-pointer"
          >
            Lihat Sebaran Pohon di Peta
          </button>
        </div>
      </section>
    </div>
  );
}
