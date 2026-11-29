import type { PageView } from '../types';

interface FooterProps {
  onNavigate: (page: PageView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-[#DDE3DA] bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-2">
            <p className="font-display text-base font-bold text-[#132018]">
              K-POP DLH Kota Malang
            </p>
            <p className="text-sm leading-relaxed text-[#4A594E]">
              Sistem Pemetaan dan Pengelolaan Pohon Kota Malang · Bidang Ruang Terbuka Hijau (RTH), Dinas Lingkungan Hidup (DLH) Kota Malang.
            </p>
            <p className="text-xs text-[#68776C]">
              Jl. Bingkil No. 1, Ciptomulyo, Kec. Sukun, Kota Malang, Jawa Timur 65148
            </p>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="text-xs font-semibold text-[#68776C]">Navigasi Layanan</p>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="text-left text-[#4A594E] hover:text-[#14532D] cursor-pointer"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="text-left text-[#4A594E] hover:text-[#14532D] cursor-pointer"
              >
                Peta Pohon
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="text-left text-[#4A594E] hover:text-[#14532D] cursor-pointer"
              >
                Laporkan Pohon
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="text-left text-[#4A594E] hover:text-[#14532D] cursor-pointer"
              >
                Lacak Laporan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="text-left text-[#4A594E] hover:text-[#14532D] cursor-pointer col-span-2"
              >
                Tentang & Kemitraan (Afiliasi Pohon)
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 md:text-right">
            <p className="text-xs font-semibold text-[#68776C]">Akses Petugas</p>
            <p className="text-xs leading-relaxed text-[#68776C]">
              Pembaruan status tindak lanjut hanya dilakukan oleh petugas Bidang RTH DLH Kota Malang.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('officer')}
              className="inline-block text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
            >
              Portal Petugas DLH →
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[#DDE3DA] pt-6 text-xs text-[#68776C] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Dinas Lingkungan Hidup Kota Malang · Bidang RTH</span>
          <span>Layanan Pengaduan Pohon Berisiko Terintegrasi</span>
        </div>
      </div>
    </footer>
  );
}
