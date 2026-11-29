export type PageView =
  | 'home'
  | 'map'
  | 'report'
  | 'confirmation'
  | 'track'
  | 'about'
  | 'officer';

export type TreeCondition = 'Sehat' | 'Perlu Pemangkasan' | 'Berisiko';

export type ReportStatus = 'Diterima' | 'Diverifikasi' | 'Ditangani';

export interface MaintenanceRecord {
  date: string;
  action: string;
  notes: string;
}

export interface TreeItem {
  id: number;
  code: string;
  species: string;
  commonName: string;
  kecamatan: string;
  address: string;
  lat: number;
  lng: number;
  condition: TreeCondition;
  heightMeters: number;
  diameterCm: number;
  lastInspectedAt: string;
  maintenanceHistory: MaintenanceRecord[];
}

export interface ReportPhoto {
  id: number;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StatusHistoryEntry {
  status: ReportStatus;
  note: string;
  changedAt: string;
}

export interface PublicReport {
  ticketCode: string;
  lat: number;
  lng: number;
  kecamatan: string;
  addressLandmark: string | null;
  treeId: number | null;
  treeCode: string | null;
  hazardCategory: string;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  photos: ReportPhoto[];
  statusHistory: StatusHistoryEntry[];
  recipient: string;
}

export interface OfficerReport extends PublicReport {
  reporterName: string | null;
  reporterContact: string | null;
}

export interface ReportDraftPrefill {
  lat: number;
  lng: number;
  addressLandmark?: string;
  treeId?: number;
  treeCode?: string;
  treeName?: string;
  kecamatan?: string;
}

export interface PublicStats {
  totalTrees: number;
  totalReports: number;
  verifiedOrHandledReports: number;
  handledReports: number;
  kecamatanCount: number;
}
