import type {
  DemographicsResponse,
  DwellResponse,
  EntryExitRecord,
  FootfallResponse,
  LoginResponse,
  OccupancyPoint,
  PaginatedEntries,
} from '../types/api';

export const MOCK_LOGIN_RESPONSE: LoginResponse = {
  token: 'mock-jwt-token-demo-session',
  user: {
    id: 'demo-user-1',
    email: 'demo@kloudspot.local',
    role: 'admin',
  },
};

export function getMockFootfall(siteId: string, fromUtc: number, toUtc: number): FootfallResponse {
  const isYesterday = Date.now() - toUtc > 43_200_000;
  return {
    siteId,
    fromUtc,
    toUtc,
    footfall: isYesterday ? 2707 : 2436,
  };
}

export function getMockDwell(siteId: string, fromUtc: number, toUtc: number): DwellResponse {
  const isYesterday = Date.now() - toUtc > 43_200_000;
  return {
    siteId,
    fromUtc,
    toUtc,
    avgDwellMinutes: isYesterday ? 8.0 : 8.5,
    dwellRecords: isYesterday ? 1120 : 1248,
  };
}

export function getMockOccupancy(fromUtc: number, toUtc: number): OccupancyPoint[] {
  const isYesterday = Date.now() - toUtc > 43_200_000;
  const hours = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const counts = isYesterday
    ? [135, 142, 148, 155, 160, 158, 168, 165, 172, 180, 185]
    : [152, 156, 160, 168, 174, 164, 182, 177, 188, 198, 205];

  return hours.map((time, idx) => ({
    utc: fromUtc + idx * 3_600_000,
    time,
    count: counts[idx],
  }));
}

export function getMockDemographics(fromUtc: number): DemographicsResponse {
  const hours = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const maleSeries = [180, 184, 188, 192, 198, 195, 206, 204, 210, 216, 224];
  const femaleSeries = [138, 140, 142, 146, 150, 145, 154, 152, 158, 162, 168];

  const buckets = hours.map((time, idx) => ({
    utc: fromUtc + idx * 3_600_000,
    time,
    male: maleSeries[idx],
    female: femaleSeries[idx],
  }));

  return {
    buckets,
    totalMale: 550,
    totalFemale: 450,
  };
}

const MOCK_ENTRIES_BASE: EntryExitRecord[] = [
  {
    personId: 'p-01',
    personName: 'Alice Johnson',
    entryUtc: 1734332700000,
    entryLocal: '2026-12-16T11:05:00',
    exitUtc: null,
    exitLocal: null,
    dwellMinutes: null,
    zoneId: 'z-main',
    zoneName: 'Main Atrium',
    severity: 'low',
    gender: 'Female',
  },
  {
    personId: 'p-02',
    personName: 'Brian Smith',
    entryUtc: 1734332580000,
    entryLocal: '2026-12-16T11:03:00',
    exitUtc: null,
    exitLocal: null,
    dwellMinutes: null,
    zoneId: 'z-north',
    zoneName: 'North Entrance',
    severity: 'medium',
    gender: 'Male',
  },
  {
    personId: 'p-03',
    personName: 'Catherine Lee',
    entryUtc: 1734332400000,
    entryLocal: '2026-12-16T11:00:00',
    exitUtc: null,
    exitLocal: null,
    dwellMinutes: null,
    zoneId: 'z-food',
    zoneName: 'Food Court',
    severity: 'low',
    gender: 'Female',
  },
  {
    personId: 'p-04',
    personName: 'David Brown',
    entryUtc: 1734331800000,
    entryLocal: '2026-12-16T10:50:00',
    exitUtc: 1734333000000,
    exitLocal: '2026-12-16T11:10:00',
    dwellMinutes: 20,
    zoneId: 'z-main',
    zoneName: 'Main Atrium',
    severity: 'low',
    gender: 'Male',
  },
  {
    personId: 'p-05',
    personName: 'Eva White',
    entryUtc: 1734333600000,
    entryLocal: '2026-12-16T11:20:00',
    exitUtc: 1734334200000,
    exitLocal: '2026-12-16T11:30:00',
    dwellMinutes: 10,
    zoneId: 'z-east',
    zoneName: 'East Wing',
    severity: 'low',
    gender: 'Female',
  },
  {
    personId: 'p-06',
    personName: 'Frank Green',
    entryUtc: 1734335400000,
    entryLocal: '2026-12-16T11:50:00',
    exitUtc: 1734336600000,
    exitLocal: '2026-12-16T12:10:00',
    dwellMinutes: 20,
    zoneId: 'z-north',
    zoneName: 'North Entrance',
    severity: 'high',
    gender: 'Male',
  },
  {
    personId: 'p-07',
    personName: 'Grace Taylor',
    entryUtc: 1734331800000,
    entryLocal: '2026-12-16T10:50:00',
    exitUtc: 1734333000000,
    exitLocal: '2026-12-16T11:10:00',
    dwellMinutes: 20,
    zoneId: 'z-main',
    zoneName: 'Main Atrium',
    severity: 'low',
    gender: 'Female',
  },
  {
    personId: 'p-08',
    personName: 'Henry Wilson',
    entryUtc: 1734331800000,
    entryLocal: '2026-12-16T10:50:00',
    exitUtc: 1734333000000,
    exitLocal: '2026-12-16T11:10:00',
    dwellMinutes: 20,
    zoneId: 'z-food',
    zoneName: 'Food Court',
    severity: 'low',
    gender: 'Male',
  },
  {
    personId: 'p-09',
    personName: 'Isabella Martinez',
    entryUtc: 1734331800000,
    entryLocal: '2026-12-16T10:50:00',
    exitUtc: 1734333000000,
    exitLocal: '2026-12-16T11:10:00',
    dwellMinutes: 20,
    zoneId: 'z-east',
    zoneName: 'East Wing',
    severity: 'low',
    gender: 'Female',
  },
  {
    personId: 'p-10',
    personName: 'Jack Thompson',
    entryUtc: 1734331800000,
    entryLocal: '2026-12-16T10:50:00',
    exitUtc: 1734333000000,
    exitLocal: '2026-12-16T11:10:00',
    dwellMinutes: 20,
    zoneId: 'z-main',
    zoneName: 'Main Atrium',
    severity: 'low',
    gender: 'Male',
  },
];

export function getMockEntries(
  siteId: string,
  pageNumber: number,
  pageSize: number,
): PaginatedEntries {
  const totalPages = 5;
  const totalRecords = totalPages * pageSize;
  const records = MOCK_ENTRIES_BASE.slice(0, pageSize).map((item, idx) => ({
    ...item,
    personId: `${item.personId}-p${pageNumber}-${idx}`,
  }));

  return {
    siteId,
    pageNumber,
    pageSize,
    totalPages,
    totalRecords,
    records,
  };
}
