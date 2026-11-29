import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PublicReport, ReportDraftPrefill } from '../types';
import {
  HAZARD_CATEGORIES,
  MALANG_BOUNDARY_POLYGON,
  MALANG_CENTER,
  RECIPIENT_LABEL,
  inferKecamatan,
  isWithinKotaMalang,
} from '../utils/malangGeo';

interface ReportFormPageProps {
  prefill: ReportDraftPrefill | null;
  onClearPrefill: () => void;
  onSuccess: (report: PublicReport) => void;
}

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 3;

function createPickerIcon(isValid: boolean): L.DivIcon {
  const color = isValid ? '#14532D' : '#B91C1C';
  return L.divIcon({
    className: 'kpop-picker-pin',
    iconSize: [36, 36],
    iconAnchor: [18, 34],
    html: `<svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 3C11.925 3 7 7.925 7 14c0 8.25 11 19 11 19s11-10.75 11-19c0-6.075-4.925-11-11-11z" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="18" cy="14" r="4.5" fill="#FFFFFF"/>
    </svg>`,
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReportFormPage({ prefill, onClearPrefill, onSuccess }: ReportFormPageProps) {
  const initialLat = prefill?.lat ?? MALANG_CENTER[0];
  const initialLng = prefill?.lng ?? MALANG_CENTER[1];

  const [lat, setLat] = useState<number>(initialLat);
  const [lng, setLng] = useState<number>(initialLng);
  const [addressLandmark, setAddressLandmark] = useState<string>(prefill?.addressLandmark ?? '');
  const [hazardCategory, setHazardCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterContact, setReporterContact] = useState<string>('');

  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);

  const [photoError, setPhotoError] = useState<string | null>(null);
  const [hazardError, setHazardError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Idempotency key for current report attempt (NFR-04)
  const submissionIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isInsideMalang = isWithinKotaMalang(lat, lng);
  const detectedKecamatan = isInsideMalang ? inferKecamatan(lat, lng) : null;

  // Sync if user arrives with a new prefill from Peta Pohon
  useEffect(() => {
    if (!prefill) return;
    setLat(prefill.lat);
    setLng(prefill.lng);
    if (prefill.addressLandmark) {
      setAddressLandmark(prefill.addressLandmark);
    }
    if (mapRef.current && markerRef.current) {
      mapRef.current.setView([prefill.lat, prefill.lng], 16);
      markerRef.current.setLatLng([prefill.lat, prefill.lng]);
    }
  }, [prefill]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Leaflet location picker map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: prefill ? 16 : 13,
      minZoom: 11,
      maxZoom: 18,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.polygon(MALANG_BOUNDARY_POLYGON, {
      color: '#14532D',
      weight: 2,
      opacity: 0.6,
      dashArray: '6 5',
      fillColor: '#14532D',
      fillOpacity: 0.04,
      interactive: false,
    }).addTo(map);

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: createPickerIcon(isWithinKotaMalang(initialLat, initialLng)),
    }).addTo(map);

    const updateCoordinates = (newLat: number, newLng: number) => {
      const roundedLat = Number(newLat.toFixed(6));
      const roundedLng = Number(newLng.toFixed(6));
      setLat(roundedLat);
      setLng(roundedLng);
      setLocationError(null);
      marker.setLatLng([roundedLat, roundedLng]);
      marker.setIcon(createPickerIcon(isWithinKotaMalang(roundedLat, roundedLng)));
    };

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      updateCoordinates(pos.lat, pos.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      updateCoordinates(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep pin icon color updated with validity
  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      markerRef.current.setIcon(createPickerIcon(isInsideMalang));
    }
  }, [lat, lng, isInsideMalang]);

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      setGpsMessage('Peramban Anda tidak mendukung GPS. Silakan klik peta atau geser pin secara manual.');
      return;
    }

    setGpsStatus('loading');
    setGpsMessage('Mengambil posisi GPS perangkat...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLat = Number(position.coords.latitude.toFixed(6));
        const nextLng = Number(position.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setLocationError(null);

        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([nextLat, nextLng], 16, { animate: true });
          markerRef.current.setLatLng([nextLat, nextLng]);
        }

        if (isWithinKotaMalang(nextLat, nextLng)) {
          setGpsStatus('success');
          setGpsMessage(
            `Lokasi GPS berhasil ditemukan di Kecamatan ${inferKecamatan(nextLat, nextLng)}. Anda tetap dapat menggeser pin untuk penyesuaian.`
          );
        } else {
          setGpsStatus('error');
          setGpsMessage(
            'Titik GPS Anda terdeteksi di luar wilayah Kota Malang. Silakan geser atau klik pin pada peta di dalam area batas Kota Malang.'
          );
        }
      },
      (geoErr) => {
        setGpsStatus('error');
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setGpsMessage(
            'Izin lokasi GPS ditolak. Tidak masalah—Anda tetap dapat menandai lokasi dengan mengklik peta atau menggeser pin secara manual.'
          );
        } else {
          setGpsMessage(
            'Sinyal GPS tidak tersedia saat ini. Silakan klik langsung pada peta atau geser pin ke lokasi pohon.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleResetCenter = () => {
    setLat(MALANG_CENTER[0]);
    setLng(MALANG_CENTER[1]);
    setLocationError(null);
    if (mapRef.current) {
      mapRef.current.setView(MALANG_CENTER, 14, { animate: true });
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setPhotoError(null);
    const incoming = Array.from(fileList);

    if (photos.length + incoming.length > MAX_PHOTOS) {
      setPhotoError(`Maksimal ${MAX_PHOTOS} foto per laporan. Hapus salah satu foto terlebih dahulu.`);
      e.target.value = '';
      return;
    }

    const accepted: PhotoItem[] = [];
    for (const file of incoming) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setPhotoError(
          `Format "${file.name}" tidak didukung. Gunakan foto berformat JPG, PNG, atau WebP.`
        );
        e.target.value = '';
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setPhotoError(
          `Ukuran "${file.name}" (${formatBytes(file.size)}) melebihi batas maksimal 5 MB per foto.`
        );
        e.target.value = '';
        return;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPhotos((prev) => [...prev, ...accepted]);
    e.target.value = '';
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    setPhotoError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setLocationError(null);
    setHazardError(null);
    setPhotoError(null);
    setSubmitError(null);

    let hasClientError = false;

    if (!isWithinKotaMalang(lat, lng)) {
      setLocationError(
        'Pin lokasi harus berada di dalam batas wilayah Kota Malang. Geser pin ke area dalam garis batas hijau.'
      );
      hasClientError = true;
    }

    if (!hazardCategory) {
      setHazardError('Pilih salah satu kategori bahaya pohon.');
      hasClientError = true;
    }

    if (photos.length < 1) {
      setPhotoError('Unggah minimal 1 foto kondisi pohon (maksimal 3 foto).');
      hasClientError = true;
    }

    if (hasClientError) {
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('clientSubmissionId', submissionIdRef.current);
      formData.append('lat', String(lat));
      formData.append('lng', String(lng));
      formData.append('hazardCategory', hazardCategory);
      if (addressLandmark.trim()) formData.append('addressLandmark', addressLandmark.trim());
      if (description.trim()) formData.append('description', description.trim());
      if (reporterName.trim()) formData.append('reporterName', reporterName.trim());
      if (reporterContact.trim()) formData.append('reporterContact', reporterContact.trim());
      if (prefill?.treeId) formData.append('treeId', String(prefill.treeId));

      photos.forEach((p) => {
        formData.append('photos', p.file);
      });

      const response = await fetch('/api/reports', {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json()) as PublicReport & { error?: string };

      if (!response.ok) {
        throw new Error(data.error || 'Gagal mengirim laporan. Mohon periksa kembali isian Anda.');
      }

      onSuccess(data);
    } catch (err: unknown) {
      // Preserve all user inputs on failure (NFR-04)
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan saat mengirim laporan. Data Anda tetap tersimpan di formulir ini.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 py-8 sm:px-6 space-y-8">
      {/* Official Recipient Header (FR-02, Business Rule #9) */}
      <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#68776C]">
          <span>Layanan Pengaduan Publik Resmi · Tanpa Perlu Login</span>
          <span>Diproses langsung di situs K-POP</span>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#132018] sm:text-3xl">
          Formulir Lapor Pohon Berisiko
        </h1>
        <div className="flex items-start gap-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-sm text-[#14532D]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Penerima Laporan: {RECIPIENT_LABEL}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#166534]">
              Laporan Anda dikirim langsung ke Bidang Ruang Terbuka Hijau Dinas Lingkungan Hidup Kota Malang dan langsung memperoleh Kode Tiket tanda terima.
            </p>
          </div>
        </div>
      </section>

      {/* Prefill banner from Peta Pohon */}
      {prefill?.treeCode && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#DDE3DA] bg-[#EEF1EC] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <p className="font-semibold text-[#132018]">
              Melaporkan Pohon Terdaftar: {prefill.treeName} ({prefill.treeCode})
            </p>
            <p className="text-xs text-[#4A594E]">
              Lokasi pada peta dan patokan alamat telah diisi otomatis dari Peta Pohon.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearPrefill}
            className="self-start rounded-lg border border-[#DDE3DA] bg-white px-3 py-1.5 text-xs font-medium text-[#132018] hover:bg-[#F7F8F5] cursor-pointer sm:self-center"
          >
            Lepas Tautan Pohon
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Step 1: Location (FR-03) */}
        <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-5">
          <div className="flex flex-col gap-3 border-b border-[#DDE3DA] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#132018]">
                1. Lokasi Pohon <span className="text-[#B91C1C]">*</span>
              </h2>
              <p className="mt-0.5 text-xs text-[#4A594E]">
                Gunakan GPS otomatis atau klik peta / geser pin ke lokasi pohon di wilayah Kota Malang.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleUseGps}
                disabled={gpsStatus === 'loading'}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#14532D] bg-[#F0FDF4] px-3.5 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {gpsStatus === 'loading' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Gunakan Lokasi GPS Saya</span>
              </button>
              <button
                type="button"
                onClick={handleResetCenter}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3 py-2 text-xs font-medium text-[#4A594E] hover:bg-[#EEF1EC] transition-colors cursor-pointer"
              >
                Pusatkan ke Balai Kota
              </button>
            </div>
          </div>

          {gpsMessage && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed ${
                gpsStatus === 'success'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
                  : gpsStatus === 'error'
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#DDE3DA] bg-[#F7F8F5] text-[#4A594E]'
              }`}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{gpsMessage}</span>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-[#DDE3DA] bg-[#EEF1EC]">
            <div
              ref={mapContainerRef}
              className="h-[300px] w-full sm:h-[340px]"
              aria-label="Peta pemilih koordinat lokasi pohon di Kota Malang"
            />
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs">
              {isInsideMalang ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#14532D] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[#14532D]">
                    Dalam Wilayah Kota Malang (Kec. {detectedKecamatan})
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-[#B91C1C] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[#B91C1C]">
                    Di Luar Wilayah Kota Malang — Geser pin ke dalam garis batas hijau
                  </span>
                </>
              )}
            </div>
            <span className="font-mono-tabular text-xs text-[#4A594E]">
              {lat.toFixed(6)}, {lng.toFixed(6)}
            </span>
          </div>

          {locationError && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locationError}</span>
            </p>
          )}

          <div>
            <label htmlFor="address-landmark" className="block text-sm font-medium text-[#132018]">
              Alamat atau Patokan Lokasi <span className="text-xs font-normal text-[#68776C]">(Opsional)</span>
            </label>
            <input
              id="address-landmark"
              type="text"
              maxLength={240}
              value={addressLandmark}
              onChange={(e) => setAddressLandmark(e.target.value)}
              placeholder="Contoh: Jl. Ijen sisi barat, depan gerbang museum atau dekat halte"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
            />
          </div>
        </section>

        {/* Step 2: Hazard Category & Description */}
        <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-5">
          <div className="border-b border-[#DDE3DA] pb-4">
            <h2 className="font-display text-lg font-bold text-[#132018]">
              2. Kategori Bahaya & Kondisi <span className="text-[#B91C1C]">*</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4A594E]">
              Pilih kondisi risiko utama pohon agar tim Bidang RTH dapat menyiapkan peralatan yang sesuai.
            </p>
          </div>

          <fieldset className="space-y-3">
            <legend className="sr-only">Kategori Bahaya Pohon</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HAZARD_CATEGORIES.map((cat) => {
                const selected = hazardCategory === cat.label;
                return (
                  <label
                    key={cat.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                      selected
                        ? 'border-[#14532D] bg-[#F0FDF4]'
                        : 'border-[#DDE3DA] bg-[#F7F8F5] hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hazardCategory"
                      value={cat.label}
                      checked={selected}
                      onChange={() => {
                        setHazardCategory(cat.label);
                        setHazardError(null);
                      }}
                      className="mt-1 h-4 w-4 accent-[#14532D]"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-[#132018]">{cat.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#4A594E]">
                        {cat.description}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {hazardError && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{hazardError}</span>
            </p>
          )}

          <div>
            <label htmlFor="hazard-description" className="block text-sm font-medium text-[#132018]">
              Deskripsi Tambahan Kondisi <span className="text-xs font-normal text-[#68776C]">(Opsional)</span>
            </label>
            <textarea
              id="hazard-description"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan singkat kondisi pohon, perkiraan ketinggian dahan, atau dampak ke lalu lintas/warga sekitar..."
              className="mt-1.5 w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2.5 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
            />
          </div>
        </section>

        {/* Step 3: Photo Upload (FR-04) */}
        <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-5">
          <div className="border-b border-[#DDE3DA] pb-4">
            <h2 className="font-display text-lg font-bold text-[#132018]">
              3. Foto Kondisi Pohon <span className="text-[#B91C1C]">*</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4A594E]">
              Unggah 1 hingga 3 foto (format JPG, PNG, atau WebP, maksimal 5 MB per foto).
            </p>
          </div>

          <div className="space-y-4">
            <input
              ref={fileInputRef}
              id="photo-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              className="sr-only"
            />

            {photos.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#9DB2A3] bg-[#F7F8F5] px-6 py-8 text-center hover:border-[#14532D] hover:bg-[#F0FDF4]/50 transition-colors cursor-pointer"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#DDE3DA] bg-white text-[#14532D]">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#132018]">
                    Pilih atau Ambil Foto Kondisi Pohon
                  </p>
                  <p className="text-xs text-[#68776C]">
                    JPG, PNG, atau WebP · Maks. 5 MB/foto · Tersisa {MAX_PHOTOS - photos.length} slot foto
                  </p>
                </div>
              </button>
            )}

            {photoError && (
              <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoError}</span>
              </p>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {photos.map((item, idx) => (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl border border-[#DDE3DA] bg-[#F7F8F5]"
                  >
                    <div className="aspect-[4/3] w-full bg-[#EEF1EC]">
                      <img
                        src={item.previewUrl}
                        alt={`Pratinjau foto kondisi pohon ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#132018]">
                          {item.file.name}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-[#68776C]">
                          {formatBytes(item.file.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(item.id)}
                        aria-label={`Hapus foto ${item.file.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE3DA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Step 4: Optional Reporter Contact (FR-02, Business Rule #10) */}
        <section className="rounded-xl border border-[#DDE3DA] bg-white p-6 space-y-4">
          <div className="border-b border-[#DDE3DA] pb-4">
            <h2 className="font-display text-lg font-bold text-[#132018]">
              4. Identitas Pelapor <span className="text-xs font-normal text-[#68776C]">(Opsional)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4A594E]">
              Anda dapat melapor secara anonim. Jika diisi, nama dan kontak hanya digunakan oleh petugas internal DLH dan tidak ditampilkan pada hasil pelacakan publik.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reporter-name" className="block text-sm font-medium text-[#132018]">
                Nama Pelapor
              </label>
              <input
                id="reporter-name"
                type="text"
                maxLength={100}
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Nama Anda (opsional)"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reporter-contact" className="block text-sm font-medium text-[#132018]">
                Nomor Telepon / Kontak
              </label>
              <input
                id="reporter-contact"
                type="text"
                maxLength={60}
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                placeholder="Mis. 0812xxxxxxxx (opsional)"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#DDE3DA] bg-[#F7F8F5] px-3.5 py-2 text-sm text-[#132018] placeholder:text-[#68776C] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Submit Section */}
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-xl border border-[#DDE3DA] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-[#4A594E]">
            <Camera className="h-4 w-4 text-[#14532D] shrink-0" aria-hidden="true" />
            <span>Dikirim langsung ke {RECIPIENT_LABEL}</span>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#14532D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Mengirim Laporan...</span>
              </>
            ) : (
              <span>Kirim Laporan Sekarang</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
