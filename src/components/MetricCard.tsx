import type { DeltaResult } from '../utils/format';

export interface MetricCardProps {
  label: string;
  value: string | number | null;
  delta: DeltaResult | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  highlightPulse?: boolean;
  upIsGood?: boolean;
}

export function MetricCard({
  label,
  value,
  delta,
  isLoading,
  error,
  onRetry,
  highlightPulse = false,
  upIsGood = true,
}: MetricCardProps): JSX.Element {
  if (isLoading) {
    return (
      <div className="px-5 py-4">
        <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-7 w-28 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 h-3 w-36 animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-5 py-4">
        <span className="text-xs font-medium text-slate-600">{label}</span>
        <p className="mt-2 text-xs text-red-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Retry
        </button>
      </div>
    );
  }

  const isDown = delta?.direction === 'down';
  const isFlat = delta?.direction === 'flat';
  const isPositiveOutcome = isFlat
    ? null
    : upIsGood
      ? delta?.direction === 'up'
      : delta?.direction === 'down';

  const trendColor =
    isPositiveOutcome === null ? '#64748b' : isPositiveOutcome ? '#16a34a' : '#dc2626';
  const textColorClass =
    isPositiveOutcome === null
      ? 'text-slate-500'
      : isPositiveOutcome
        ? 'text-emerald-600'
        : 'text-red-600';

  return (
    <div
      className={`px-4 py-4 transition-colors duration-500 xl:px-5 ${
        highlightPulse ? 'bg-teal-50/70' : ''
      }`}
    >
      <div className="text-xs font-medium text-slate-600">{label}</div>
      <div className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-slate-900">
        {value ?? '—'}
      </div>

      {delta ? (
        <div className="mt-3 space-y-1">
          <svg
            viewBox="0 0 28 14"
            className="h-3.5 w-7"
            fill="none"
            aria-hidden="true"
          >
            {isDown ? (
              <path
                d="M2 3 L9 9 L15 5 L25 11 M21 11 H25 V7"
                stroke={trendColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M2 11 L9 5 L15 9 L25 3 M21 3 H25 V7"
                stroke={trendColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
          <p className={`text-xs font-medium ${textColorClass}`}>{delta.label}</p>
        </div>
      ) : null}
    </div>
  );
}
