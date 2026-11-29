export const RECIPIENT_LABEL = 'Bidang RTH — DLH Kota Malang';

export const MALANG_CENTER: [number, number] = [-7.9778, 112.634];

export const KECAMATAN_LIST = [
  'Klojen',
  'Blimbing',
  'Lowokwaru',
  'Sukun',
  'Kedungkandang',
] as const;

export type KecamatanMalang = (typeof KECAMATAN_LIST)[number];

export interface HazardCategoryOption {
  id: string;
  label: string;
  description: string;
}

export const HAZARD_CATEGORIES: HazardCategoryOption[] = [
  {
    id: 'pohon_condong',
    label: 'Pohon Condong / Miring Berbahaya',
    description: 'Batang pohon miring tajam ke arah jalan, trotoar, atau bangunan.',
  },
  {
    id: 'dahan_patah',
    label: 'Dahan Patah / Menggantung',
    description: 'Cabang atau dahan besar patah dan berpotensi jatuh menimpa pengguna jalan.',
  },
  {
    id: 'batang_lapuk',
    label: 'Batang Lapuk / Keropos',
    description: 'Bagian pangkal atau batang utama berlubang, busuk, atau terserang hama.',
  },
  {
    id: 'akar_terangkat',
    label: 'Akar Terangkat / Mengangkat Trotoar',
    description: 'Perakaran tercabut dari tanah atau merusak jalan dan saluran air.',
  },
  {
    id: 'ranting_kabel',
    label: 'Tajuk Mengganggu Kabel / Rambu',
    description: 'Ranting rimbun menyentuh jaringan listrik, lampu jalan, atau rambu lalu lintas.',
  },
  {
    id: 'pohon_tumbang',
    label: 'Pohon Tumbang / Menutup Akses',
    description: 'Pohon roboh sebagian atau seluruhnya di jalan atau fasilitas umum.',
  },
];

// Poligon batas wilayah administratif Kota Malang (5 kecamatan: Lowokwaru, Blimbing, Klojen, Sukun, Kedungkandang)
export const MALANG_BOUNDARY_POLYGON: [number, number][] = [
  [-7.912, 112.596],
  [-7.910, 112.642],
  [-7.921, 112.668],
  [-7.946, 112.685],
  [-7.975, 112.696],
  [-8.012, 112.694],
  [-8.046, 112.671],
  [-8.055, 112.634],
  [-8.044, 112.596],
  [-8.014, 112.572],
  [-7.981, 112.567],
  [-7.948, 112.571],
  [-7.924, 112.581],
];

const KECAMATAN_CENTROIDS: Record<KecamatanMalang, [number, number]> = {
  Klojen: [-7.9772, 112.6305],
  Blimbing: [-7.9435, 112.6462],
  Lowokwaru: [-7.9428, 112.6078],
  Sukun: [-8.0068, 112.6132],
  Kedungkandang: [-8.0025, 112.6638],
};

export function isWithinKotaMalang(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;

  // Quick bounding box filter
  if (lat < -8.058 || lat > -7.908 || lng < 112.565 || lng > 112.698) {
    return false;
  }

  // Ray-casting point-in-polygon
  let inside = false;
  for (
    let i = 0, j = MALANG_BOUNDARY_POLYGON.length - 1;
    i < MALANG_BOUNDARY_POLYGON.length;
    j = i++
  ) {
    const [yi, xi] = MALANG_BOUNDARY_POLYGON[i];
    const [yj, xj] = MALANG_BOUNDARY_POLYGON[j];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

export function inferKecamatan(lat: number, lng: number): KecamatanMalang {
  let nearest: KecamatanMalang = 'Klojen';
  let minDistanceSq = Infinity;

  for (const kec of KECAMATAN_LIST) {
    const [cLat, cLng] = KECAMATAN_CENTROIDS[kec];
    const dSq = (lat - cLat) ** 2 + (lng - cLng) ** 2;
    if (dSq < minDistanceSq) {
      minDistanceSq = dSq;
      nearest = kec;
    }
  }

  return nearest;
}

export function formatIndonesianDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date) + ' WIB';
}
