import { useEffect } from 'react';
import { useAlertQueue } from '../hooks/useAlertQueue';

function getSeverityClasses(severity: string): string {
  const normalized = severity.toLowerCase();
  if (normalized === 'high') {
    return 'border-red-300/80 bg-red-50/70 text-red-950 backdrop-blur-md';
  }
  if (normalized === 'medium') {
    return 'border-amber-300/80 bg-amber-50/70 text-amber-950 backdrop-blur-md';
  }
  return 'border-slate-200/80 bg-white/70 text-slate-900 backdrop-blur-md';
}

function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 5) {
    return 'Just now';
  }
  if (diffSec < 60) {
    return `${diffSec}s ago`;
  }
  const diffMin = Math.floor(diffSec / 60);
  return `${diffMin}m ago`;
}

export function AlertToastHost(): JSX.Element {
  const { visibleToasts, dismissToast, dismissLatestToast, setToastPaused } = useAlertQueue();

  useEffect(() => {
    if (visibleToasts.length === 0) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        dismissLatestToast();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dismissLatestToast, visibleToasts.length]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-40 flex w-full max-w-[320px] flex-col gap-2"
    >
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          onMouseEnter={() => setToastPaused(toast.id, true)}
          onMouseLeave={() => setToastPaused(toast.id, false)}
          className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-md transition-all ${getSeverityClasses(toast.severity)}`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-medium">
              <span>{toast.actionLabel}</span>
              {toast.count > 1 ? (
                <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[11px] font-semibold">
                  {toast.count}
                </span>
              ) : null}
            </div>
            <p className="truncate text-xs opacity-85">{toast.zoneLabel}</p>
            <p className="mt-0.5 text-[11px] opacity-70">
              {formatRelativeTime(toast.updatedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss alert"
            className="rounded p-0.5 text-xs opacity-70 hover:bg-black/5 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
