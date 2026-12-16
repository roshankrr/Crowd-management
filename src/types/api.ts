export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user?: {
    id: string;
    email: string;
    role?: string;
  };
}

export interface Site {
  id: string;
  name: string;
  timezone: string;
}

export interface AnalyticsRangeRequest {
  siteId: string;
  fromUtc: number;
  toUtc: number;
}

export interface DwellResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  avgDwellMinutes: number;
  dwellRecords: number;
}

export interface FootfallResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  footfall: number;
}

export interface OccupancyPoint {
  utc: number;
  time: string;
  count: number;
}

export interface DemographicBucket {
  utc: number;
  time: string;
  male: number;
  female: number;
}

export interface DemographicsResponse {
  buckets: DemographicBucket[];
  totalMale: number;
  totalFemale: number;
  total?: number;
}

export interface EntryExitRequest {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  pageNumber: number;
  pageSize: number;
}

export interface EntryExitRecord {
  personId: string;
  personName: string;
  entryUtc: number;
  entryLocal: string;
  exitUtc: number | null;
  exitLocal: string | null;
  dwellMinutes: number | null;
  zoneId: string;
  zoneName: string;
  severity: string;
  gender?: string;
  sex?: string;
}

export interface PaginatedEntries {
  siteId: string;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  records: EntryExitRecord[];
}

export interface AlertEvent {
  actionType: 'entry' | 'exit';
  zoneId: string;
  zoneName?: string;
  siteId: string;
  severity: 'high' | 'medium' | 'low' | string;
}

export interface LiveOccupancyEvent {
  siteId: string;
  zoneId?: string;
  floorId?: string;
  occupancy: number;
  timestamp?: number;
}
