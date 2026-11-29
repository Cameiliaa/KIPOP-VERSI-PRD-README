import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { PageView } from '../types';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
}

const NAV_ITEMS: Array<{ id: PageView; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'map', label: 'Peta Pohon' },
  { id: 'track', label: 'Lacak Laporan' },
  { id: 'about', label: 'Tentang & Kemitraan' },
];

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageView) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE3DA] bg-[#F7F8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-lg font-bold tracking-tight text-[#132018] whitespace-nowrap shrink-0 hover:text-[#14532D] transition-colors cursor-pointer"
        >
          K-POP Malang
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#14532D] font-semibold'
                    : 'text-[#4A594E] hover:text-[#132018]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#14532D]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('report')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Laporkan Pohon
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#DDE3DA] bg-white text-[#132018] hover:bg-[#EEF1EC] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="border-t border-[#DDE3DA] bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF1EC] text-[#14532D] font-semibold'
                      : 'text-[#132018] hover:bg-[#F7F8F5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('report')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors cursor-pointer"
            >
              Laporkan Pohon
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
