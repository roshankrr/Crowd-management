import { config } from '../config';
import {
  getMockDemographics,
  getMockDwell,
  getMockEntries,
  getMockFootfall,
  getMockOccupancy,
} from '../mocks/fixtures';
import { apiClient } from './client';
import type {
  AnalyticsRangeRequest,
  DemographicBucket,
  DemographicsResponse,
  DwellResponse,
  EntryExitRequest,
  FootfallResponse,
  OccupancyPoint,
  PaginatedEntries,
  Site,
} from '../types/api';
import { formatHourLabel } from '../utils/format';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readNumber(record: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return fallback;
}

function readUtcMs(record: Record<string, unknown>): number {
  const utc = record.utc ?? record.timestamp ?? record.fromUtc;
  if (typeof utc === 'number' && Number.isFinite(utc)) {
    return utc;
  }
  if (typeof utc === 'string') {
    const parsed = Date.parse(utc);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

function extractArray(payload: unknown, nestedKeys: string[]): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (isRecord(payload)) {
    for (const key of nestedKeys) {
      if (Array.isArray(payload[key])) {
        return payload[key] as unknown[];
      }
    }
  }
  return [];
}

export async function fetchSites(): Promise<Site[]> {
  if (config.useMock) {
    return [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Avenue Mall',
        timezone: 'Asia/Dubai',
      },
    ];
  }

  const { data } = await apiClient.get<unknown>('/api/sites');
  const rawSites = extractArray(data, ['sites', 'data', 'items']);

  return rawSites
    .filter(isRecord)
    .map((site) => ({
      id:
        (typeof site.siteId === 'string' && site.siteId) ||
        (typeof site.id === 'string' && site.id) ||
        '',
      name:
        (typeof site.name === 'string' && site.name) ||
        (typeof site.siteName === 'string' && site.siteName) ||
        'Site',
      timezone:
        (typeof site.timezone === 'string' && site.timezone) ||
        (typeof site.tz === 'string' && site.tz) ||
        'UTC',
    }))
    .filter((site) => site.id.length > 0);
}

export async function fetchFootfall(body: AnalyticsRangeRequest): Promise<FootfallResponse> {
  if (config.useMock) {
    return getMockFootfall(body.siteId, body.fromUtc, body.toUtc);
  }
  const { data } = await apiClient.post<FootfallResponse>('/api/analytics/footfall', body);
  return data;
}

export async function fetchDwell(body: AnalyticsRangeRequest): Promise<DwellResponse> {
  if (config.useMock) {
    return getMockDwell(body.siteId, body.fromUtc, body.toUtc);
  }
  const { data } = await apiClient.post<DwellResponse>('/api/analytics/dwell', body);
  return data;
}

export async function fetchOccupancy(
  body: AnalyticsRangeRequest,
  timezone: string,
): Promise<OccupancyPoint[]> {
  if (config.useMock) {
    return getMockOccupancy(body.fromUtc, body.toUtc);
  }

  const { data } = await apiClient.post<unknown>('/api/analytics/occupancy', body);
  const rawBuckets = extractArray(data, ['buckets', 'occupancy', 'data', 'series']);

  return rawBuckets.filter(isRecord).map((bucket) => {
    const utc = readUtcMs(bucket);
    const count = readNumber(bucket, ['avg', 'count', 'occupancy', 'value'], 0);
    const localLabel =
      typeof bucket.local === 'string' && bucket.local.length > 0
        ? bucket.local
        : formatHourLabel(utc, timezone);

    return {
      utc,
      time: localLabel,
      count,
    };
  });
}

export async function fetchDemographics(
  body: AnalyticsRangeRequest,
  timezone: string,
): Promise<DemographicsResponse> {
  if (config.useMock) {
    return getMockDemographics(body.fromUtc);
  }

  const { data } = await apiClient.post<unknown>('/api/analytics/demographics', body);
  const rawBuckets = extractArray(data, ['buckets', 'demographics', 'data', 'series']);

  const buckets: DemographicBucket[] = rawBuckets.filter(isRecord).map((bucket) => {
    const utc = readUtcMs(bucket);
    const localLabel =
      typeof bucket.local === 'string' && bucket.local.length > 0
        ? bucket.local
        : formatHourLabel(utc, timezone);

    return {
      utc,
      time: localLabel,
      male: readNumber(bucket, ['male', 'males', 'maleCount'], 0),
      female: readNumber(bucket, ['female', 'females', 'femaleCount'], 0),
    };
  });

  // Use API-provided totals when present; otherwise sum the hourly buckets in this single adapter.
  let totalMale = 0;
  let totalFemale = 0;

  if (isRecord(data) && typeof data.totalMale === 'number' && typeof data.totalFemale === 'number') {
    totalMale = data.totalMale;
    totalFemale = data.totalFemale;
  } else {
    for (const bucket of buckets) {
      totalMale += bucket.male;
      totalFemale += bucket.female;
    }
  }

  const total =
    isRecord(data) && typeof data.total === 'number' && Number.isFinite(data.total)
      ? data.total
      : undefined;

  return {
    buckets,
    totalMale,
    totalFemale,
    total,
  };
}

export async function fetchEntryExit(
  body: EntryExitRequest,
  signal?: AbortSignal,
): Promise<PaginatedEntries> {
  if (config.useMock) {
    return getMockEntries(body.siteId, body.pageNumber, body.pageSize);
  }

  const { data } = await apiClient.post<PaginatedEntries>('/api/analytics/entry-exit', body, {
    signal,
  });
  return data;
}
