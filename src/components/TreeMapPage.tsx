import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Trees,
  X,
} from 'lucide-react';
import type { ReportDraftPrefill, TreeCondition, TreeItem } from '../types';
import {
  KECAMATAN_LIST,
  MALANG_BOUNDARY_POLYGON,
  MALANG_CENTER,
} from '../utils/malangGeo';

interface TreeMapPageProps {
  onReportTree: (prefill: ReportDraftPrefill) => void;
}

function getConditionMeta(condition: TreeCondition) {
  switch (condition) {
    case 'Berisiko':
      return {
        color: '#B91C1C',
        bgClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        icon: AlertTriangle,
        label: 'Berisiko',
      };
    case 'Perlu Pemangkasan':
      return {
        color: '#B45309',
        bgClass: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        icon: Clock,
        label: 'Perlu Pemangkasan',
      };
    default:
      return {
        color: '#14532D',
        bgClass: 'bg-[#F0FDF4] text-[#14532D] border-[#BBF7D0]',
        icon: CheckCircle2,
        label: 'Sehat',
      };
  }
}

function createTreeMarkerIcon(condition: TreeCondition, isSelected: boolean): L.DivIcon {
  const { color } = getConditionMeta(condition);
  const size = isSelected ? 34 : 26;
  const ring = isSelected ? `<circle cx="17" cy="17" r="15" fill="${color}" fill-opacity="0.22" />` : '';
  const center = isSelected ? 17 : 13;
  const radius = isSelected ? 9 : 7;

  // Distinct inner symbol for accessibility (never color alone)
  const symbol =
    condition === 'Berisiko'
      ? `<path d="M${center} ${center - 4}v4m0 2.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
      : condition === 'Perlu Pemangkasan'
      ? `<path d="M${center - 3} ${center}h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
      : `<circle cx="${center}" cy="${center}" r="2.2" fill="#fff"/>`;

  return L.divIcon({
    className: 'kpop-tree-marker',
    iconSize: [size, size],
    iconAnchor: [center, center],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      ${ring}
      <circle cx="${center}" cy="${center}" r="${radius}" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"/>
      ${symbol}
    </svg>`,
  });
}

export function TreeMapPage({ onReportTree }: TreeMapPageProps) {
  const [trees, setTrees] = useState<TreeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [kecamatanFilter, setKecamatanFilter] = useState<string>('Semua');
  const [conditionFilter, setConditionFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTree, setSelectedTree] = useState<TreeItem | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/trees')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat data peta pohon.');
        return res.json() as Promise<TreeItem[]>;
      })
      .then((data) => {
        if (!active) return;
        setTrees(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data pohon.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredTrees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trees.filter((t) => {
      if (kecamatanFilter !== 'Semua' && t.kecamatan !== kecamatanFilter) return false;
      if (conditionFilter !== 'Semua' && t.condition !== conditionFilter) return false;
      if (q) {
        const match =
          t.code.toLowerCase().includes(q) ||
          t.commonName.toLowerCase().includes(q) ||
          t.species.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q) ||
          t.kecamatan.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [trees, kecamatanFilter, conditionFilter, searchQuery]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: MALANG_CENTER,
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // Draw Kota Malang administrative boundary overlay
    L.polygon(MALANG_BOUNDARY_POLYGON, {
      color: '#14532D',
      weight: 2,
      opacity: 0.55,
      dashArray: '6 5',
      fillColor: '#14532D',
      fillOpacity: 0.04,
      interactive: false,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Sync markers whenever filteredTrees or selectedTree changes
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    filteredTrees.forEach((tree) => {
      const isSelected = selectedTree?.id === tree.id;
      const marker = L.marker([tree.lat, tree.lng], {
        icon: createTreeMarkerIcon(tree.condition, isSelected),
        title: `${tree.commonName} (${tree.code})`,
      });

      marker.on('click', () => {
        setSelectedTree(tree);
        map.panTo([tree.lat, tree.lng], { animate: true });
      });

      marker.addTo(layer);
    });
  }, [filteredTrees, selectedTree]);

  const handleSelectFromList = (tree: TreeItem) => {
    setSelectedTree(tree);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([tree.lat, tree.lng], 15, { animate: true });
    }
  };

  const handleShortcutReport = (tree: TreeItem) => {
    onReportTree({
      lat: tree.lat,
      lng: tree.lng,
      addressLandmark: `${tree.address} (Pohon ${tree.code} — ${tree.commonName})`,
      treeId: tree.id,
      treeCode: tree.code,
      treeName: `${tree.commonName} (${tree.species})`,
      kecamatan: tree.kecamatan,
    });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 border-b border-[#DDE3DA] pb-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#4A594E]">
            Inventaris Pohon Kota Malang · Bidang RTH DLH Kota Malang
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#132018] sm:text-3xl">
            Peta Pohon Kota Malang
          </h1>
          <p className="max-w-2xl text-sm text-[#4A594E]">
            Pilih titik pohon pada peta untuk melihat K-POP Detail Card atau langsung melaporkan kondisi pohon tersebut.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onReportTree({
              lat: MALANG_CENTER[0],
              lng: MALANG_CENTER[1],
            })
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          <span>Laporkan Titik Lain</span>
        </button>
      </div>

      {/* Filter Bar */}
      <section
        aria-label="Filter Peta Pohon"
        className="grid grid-cols-1 gap-4 rounded-xl border border-[#DDE3DA] bg-white p-4 md:grid-cols-12 md:items-center"
      >
        <div className="md:col-span-5 relative">
          <label htmlFor="tree-search" className="sr-only">
            Cari nama jalan, kode pohon, atau jenis pohon
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68776C]"
            aria-hidden="true"
          />
          <input
            id="tree-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari jalan, kode pohon, atau jenis (mis. Ijen, Trembesi)..."
            className="min-h-[42px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] pl-9 pr-3 py-2 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-4">
          <label htmlFor="kecamatan-filter" className="sr-only">
            Filter Kecamatan
          </label>
          <select
            id="kecamatan-filter"
            value={kecamatanFilter}
            onChange={(e) => setKecamatanFilter(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3 py-2 text-sm text-[#132018] focus:border-[#14532D] focus:bg-white focus:outline-none"
          >
            <option value="Semua">Semua Kecamatan (5 Wilayah)</option>
            {KECAMATAN_LIST.map((kec) => (
              <option key={kec} value={kec}>
                Kecamatan {kec}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="condition-filter" className="sr-only">
            Filter Kondisi Pohon
          </label>
          <select
            id="condition-filter"
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3 py-2 text-sm text-[#132018] focus:border-[#14532D] focus:bg-white focus:outline-none"
          >
            <option value="Semua">Semua Kondisi</option>
            <option value="Berisiko">Berisiko</option>
            <option value="Perlu Pemangkasan">Perlu Pemangkasan</option>
            <option value="Sehat">Sehat</option>
          </select>
        </div>
      </section>

      {/* Map + Detail Card / Tree List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Map Canvas */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-[#DDE3DA] bg-[#EEF1EC]">
            <div
              ref={mapContainerRef}
              className="h-[380px] w-full sm:h-[480px]"
              aria-label="Peta interaktif titik pohon Kota Malang"
            />
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/75 backdrop-blur-xs">
                <p className="text-sm font-medium text-[#132018]">Memuat titik pohon Kota Malang...</p>
              </div>
            )}
          </div>

          {/* Map Legend (Text + Icon, not color alone) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-[#DDE3DA] bg-white px-4 py-2.5 text-xs text-[#4A594E]">
            <span className="font-semibold text-[#132018]">Keterangan Pin:</span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
              <span>Sehat</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
              <span>Perlu Pemangkasan</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
              <span>Berisiko</span>
            </span>
            <span className="text-[#68776C] sm:ml-auto font-mono-tabular">
              Menampilkan {filteredTrees.length} dari {trees.length} pohon
            </span>
          </div>
        </div>

        {/* Right Panel: K-POP Detail Card OR Filtered List */}
        <div className="lg:col-span-5">
          {error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {selectedTree ? (
            <article
              aria-label="K-POP Detail Card"
              className="flex h-full flex-col justify-between rounded-xl border border-[#DDE3DA] bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#DDE3DA] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#68776C]">
                      <span className="font-mono-tabular font-semibold text-[#132018]">
                        {selectedTree.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Kec. {selectedTree.kecamatan}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#132018]">
                      {selectedTree.commonName}
                    </h2>
                    <p className="text-sm italic text-[#4A594E]">{selectedTree.species}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTree(null)}
                    aria-label="Tutup kartu detail pohon"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE3DA] text-[#4A594E] hover:bg-[#F7F8F5] cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Condition status (Icon + Text label) */}
                {(() => {
                  const meta = getConditionMeta(selectedTree.condition);
                  const Icon = meta.icon;
                  return (
                    <div className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold ${meta.bgClass}`}>
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Kondisi Terakhir: {meta.label}</span>
                    </div>
                  );
                })()}

                <dl className="grid grid-cols-2 gap-4 border-y border-[#DDE3DA] py-4 text-sm">
                  <div className="col-span-2">
                    <dt className="text-xs text-[#68776C]">Lokasi</dt>
                    <dd className="mt-0.5 font-medium text-[#132018]">{selectedTree.address}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#68776C]">Tinggi Perkiraan</dt>
                    <dd className="mt-0.5 font-mono-tabular font-medium text-[#132018]">
                      {selectedTree.heightMeters} m
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#68776C]">Diameter Batang</dt>
                    <dd className="mt-0.5 font-mono-tabular font-medium text-[#132018]">
                      {selectedTree.diameterCm} cm
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[#68776C]">Koordinat</dt>
                    <dd className="mt-0.5 font-mono-tabular text-xs text-[#4A594E]">
                      {selectedTree.lat.toFixed(5)}, {selectedTree.lng.toFixed(5)}
                    </dd>
                  </div>
                </dl>

                {/* Maintenance History */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#68776C]">
                    Riwayat Perawatan Pohon
                  </h3>
                  <ul className="space-y-2.5">
                    {selectedTree.maintenanceHistory.map((item, idx) => (
                      <li
                        key={`${item.date}-${idx}`}
                        className="rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-[#132018]">
                          <span>{item.action}</span>
                          <span className="font-mono-tabular text-[#68776C]">{item.date}</span>
                        </div>
                        <p className="mt-1 leading-relaxed text-[#4A594E]">{item.notes}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => handleShortcutReport(selectedTree)}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors cursor-pointer"
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Laporkan Pohon Ini</span>
                </button>
                <p className="text-center text-xs text-[#68776C]">
                  Lokasi dan kode pohon akan terisi otomatis di formulir laporan.
                </p>
              </div>
            </article>
          ) : (
            <div className="flex h-[480px] flex-col rounded-xl border border-[#DDE3DA] bg-white">
              <div className="flex items-center justify-between border-b border-[#DDE3DA] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Trees className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#132018]">
                    Daftar Titik Pohon
                  </h2>
                </div>
                <span className="font-mono-tabular text-xs text-[#68776C]">
                  {filteredTrees.length} titik
                </span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#DDE3DA]">
                {filteredTrees.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-[#4A594E]">
                    <p className="font-medium text-[#132018]">Tidak ada pohon yang sesuai filter.</p>
                    <p className="mt-1 text-xs text-[#68776C]">
                      Ubah kata kunci pencarian atau pilih kecamatan lain.
                    </p>
                  </div>
                ) : (
                  filteredTrees.map((tree) => {
                    const meta = getConditionMeta(tree.condition);
                    const Icon = meta.icon;
                    return (
                      <button
                        key={tree.id}
                        type="button"
                        onClick={() => handleSelectFromList(tree)}
                        className="w-full px-5 py-3.5 text-left hover:bg-[#F7F8F5] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-xs font-medium text-[#68776C]">
                            {tree.code} · Kec. {tree.kecamatan}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#132018]">
                            <Icon
                              className="h-3.5 w-3.5"
                              style={{ color: meta.color }}
                              aria-hidden="true"
                            />
                            <span>{meta.label}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#132018]">
                          {tree.commonName}{' '}
                          <span className="font-normal italic text-[#68776C]">({tree.species})</span>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#4A594E]">{tree.address}</p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
