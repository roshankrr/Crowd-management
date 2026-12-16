import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { fetchEntryExit, fetchSites } from '../api/analytics';
import { AppShell } from '../components/AppShell';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import type { EntryExitRecord, PaginatedEntries, Site } from '../types/api';
import { formatDwellDuration, formatLocalTime, getTodayRange } from '../utils/format';

const PAGE_SIZE = 10;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type PageItem = number | 'ellipsis';

function buildPaginationItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 1) {
    return [1];
  }
  if (totalPages <= 4) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 1) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis', currentPage, 'ellipsis', totalPages];
}

export function Entries(): JSX.Element {
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const [data, setData] = useState<PaginatedEntries | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = useCallback(
    async (site: Site, page: number, signal: AbortSignal): Promise<void> => {
      try {
        const range = getTodayRange(site.timezone);
        const result = await fetchEntryExit(
          {
            siteId: site.id,
            fromUtc: range.fromUtc,
            toUtc: range.toUtc,
            pageNumber: page,
            pageSize: PAGE_SIZE,
          },
          signal,
        );
        if (!signal.aborted) {
          setData(result);
          setIsLoading(false);
          setError(null);
        }
      } catch (err: unknown) {
        if (signal.aborted || (isAxiosError(err) && err.code === 'ERR_CANCELED')) {
          return;
        }
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Failed to load entries';
        setError(message);
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    void fetchSites()
      .then((loadedSites) => {
        if (!active) {
          return;
        }
        setSites(loadedSites);
        if (loadedSites.length > 0) {
          setSelectedSite((prev) => prev ?? loadedSites[0]);
        } else {
          setError('No sites available');
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!active) {
          return;
        }
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Failed to load sites';
        setError(message);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedSite) {
      return;
    }
    const controller = new AbortController();
    void loadEntries(selectedSite, pageNumber, controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadEntries, pageNumber, refreshTick, selectedSite]);

  const handleSiteChange = (site: Site): void => {
    setSelectedSite(site);
    setPageNumber(1);
    setIsLoading(true);
    setError(null);
  };

  const handleTodayRefresh = (): void => {
    setPageNumber(1);
    setIsLoading(true);
    setError(null);
    setRefreshTick((prev) => prev + 1);
  };

  const handlePageChange = (nextPage: number): void => {
    if (nextPage === pageNumber || isLoading) {
      return;
    }
    setPageNumber(nextPage);
    setIsLoading(true);
    setError(null);
  };

  const handleRetry = (): void => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((prev) => prev + 1);
  };

  const columns: DataTableColumn<EntryExitRecord>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (record) => (
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-700">
            {getInitials(record.personName)}
          </span>
          <span className="font-medium text-slate-800">{record.personName}</span>
        </div>
      ),
    },
    {
      key: 'sex',
      header: 'Sex',
      render: (record) => <span>{record.gender ?? record.sex ?? '--'}</span>,
    },
    {
      key: 'entry',
      header: 'Entry',
      render: (record) => <span>{formatLocalTime(record.entryLocal)}</span>,
    },
    {
      key: 'exit',
      header: 'Exit',
      render: (record) => (
        <span>{record.exitUtc === null ? '--' : formatLocalTime(record.exitLocal)}</span>
      ),
    },
    {
      key: 'dwell',
      header: 'Dwell Time',
      render: (record) => (
        <span>{record.exitUtc === null ? '--' : formatDwellDuration(record.dwellMinutes)}</span>
      ),
    },
  ];

  const records = data?.records ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const paginationItems = buildPaginationItems(pageNumber, totalPages);

  return (
    <AppShell
      sites={sites}
      selectedSite={selectedSite}
      onSelectSite={handleSiteChange}
    >
      <div className="mx-auto max-w-[1240px] space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[18px] font-semibold text-slate-900">Crowd Entries</h1>
          <button
            type="button"
            onClick={handleTodayRefresh}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
            </svg>
            <span>Today</span>
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={records}
          getRowKey={(record, index) => `${record.personId}-${record.entryUtc}-${index}`}
          isLoading={isLoading}
          error={error}
          onRetry={handleRetry}
          emptyMessage="No entries for this range"
        />

        <nav
          aria-label="Pagination"
          className="flex items-center justify-center gap-2 pt-1 text-xs text-slate-600"
        >
          <button
            type="button"
            disabled={pageNumber <= 1 || isLoading}
            onClick={() => handlePageChange(pageNumber - 1)}
            aria-label="Previous page"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:bg-slate-200/60 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.832 10l3.938 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {paginationItems.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                className="flex h-7 min-w-[28px] items-center justify-center rounded border border-slate-300 bg-white px-1.5 text-slate-500"
              >
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => handlePageChange(item)}
                disabled={isLoading}
                aria-current={item === pageNumber ? 'page' : undefined}
                className={`flex h-7 min-w-[24px] items-center justify-center px-1.5 transition-colors ${
                  item === pageNumber
                    ? 'border-b-2 border-[#009688] font-semibold text-[#009688]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={pageNumber >= totalPages || isLoading}
            onClick={() => handlePageChange(pageNumber + 1)}
            aria-label="Next page"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:bg-slate-200/60 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </nav>
      </div>
    </AppShell>
  );
}
