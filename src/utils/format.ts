export interface DeltaResult {
  direction: 'up' | 'down' | 'flat';
  label: string;
}

export interface UtcRange {
  fromUtc: number;
  toUtc: number;
}

export function formatCount(value: number): string {
  return value.toLocaleString('en-US');
}

/**
 * Formats average dwell minutes as "08min 30sec".
 */
export function formatDwellTime(avgDwellMinutes: number): string {
  const totalSeconds = Math.max(0, Math.round(avgDwellMinutes * 60));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}min ${String(seconds).padStart(2, '0')}sec`;
}

/**
 * Formats entry-exit dwell duration in minutes as "HH:MM".
 */
export function formatDwellDuration(dwellMinutes: number | null): string {
  if (dwellMinutes === null || !Number.isFinite(dwellMinutes)) {
    return '--';
  }
  const roundedMinutes = Math.max(0, Math.round(dwellMinutes));
  const hours = Math.floor(roundedMinutes / 60);
  const minutes = roundedMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatHourLabel(utcMs: number, timezone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(utcMs));
}

/**
 * Formats site-local timestamp strings (e.g. "2026-12-16T11:05:00" or "11:05 AM")
 * without converting through the browser timezone.
 */
export function formatLocalTime(localValue: string | null): string {
  if (!localValue) {
    return '--';
  }

  const timeMatch = /(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i.exec(localValue);
  if (!timeMatch) {
    return localValue;
  }

  if (timeMatch[3]) {
    const hour = Number.parseInt(timeMatch[1], 10);
    return `${String(hour).padStart(2, '0')}:${timeMatch[2]} ${timeMatch[3].toUpperCase()}`;
  }

  const hour24 = Number.parseInt(timeMatch[1], 10);
  const minute = timeMatch[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}

/**
 * Computes local midnight to now in the given IANA site timezone,
 * converted once to UTC epoch milliseconds.
 */
export function getTodayRange(timezone: string): UtcRange {
  const nowMs = Date.now();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(new Date(nowMs));
  const getPart = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((part) => part.type === type)?.value ?? '0';
    return Number.parseInt(found, 10);
  };

  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const hour = getPart('hour');
  const minute = getPart('minute');
  const second = getPart('second');

  const tzAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const offsetMs = tzAsUtcMs - Math.floor(nowMs / 1000) * 1000;
  const fromUtc = Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMs;

  return {
    fromUtc,
    toUtc: nowMs,
  };
}

/**
 * Only derived value on the Overview page: compares current window
 * against yesterday's identical window. Returns null when yesterday's
 * value is missing or zero so no fake comparison is shown.
 */
export function formatDelta(
  current: number | null | undefined,
  previous: number | null | undefined,
): DeltaResult | null {
  if (
    current === null ||
    current === undefined ||
    !Number.isFinite(current) ||
    previous === null ||
    previous === undefined ||
    !Number.isFinite(previous) ||
    previous <= 0
  ) {
    return null;
  }

  const rawPct = ((current - previous) / previous) * 100;
  const pct = Math.round(Math.abs(rawPct));

  if (rawPct > 0) {
    return { direction: 'up', label: `+${pct}% vs yesterday` };
  }
  if (rawPct < 0) {
    return { direction: 'down', label: `-${pct}% vs yesterday` };
  }
  return { direction: 'flat', label: '0% vs yesterday' };
}
