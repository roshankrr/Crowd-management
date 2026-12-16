import type { ReactNode } from 'react';

export interface ChartCardProps {
  title: string;
  legend?: ReactNode;
  isLoading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  skeletonHeightClass?: string;
  children?: ReactNode;
}

export function ChartCard({
  title,
  legend,
  isLoading = false,
  error = null,
  isEmpty = false,
  emptyMessage = 'No data for this range',
  onRetry,
  skeletonHeightClass = 'h-60',
  children,
}: ChartCardProps): JSX.Element {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {legend ? <div className="flex items-center gap-4 text-xs text-slate-600">{legend}</div> : null}
      </header>

      {isLoading ? (
        <div className={`w-full animate-pulse rounded-lg bg-slate-100 ${skeletonHeightClass}`} />
      ) : error ? (
        <div className={`flex flex-col items-center justify-center gap-2 text-center ${skeletonHeightClass}`}>
          <p className="text-xs text-red-600">{error}</p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="rounded border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : isEmpty ? (
        <div className={`flex items-center justify-center text-xs text-slate-500 ${skeletonHeightClass}`}>
          {emptyMessage}
        </div>
      ) : (
        <div>{children}</div>
      )}
    </section>
  );
}
