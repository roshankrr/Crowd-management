import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket } from "../hooks/useSocket";
import type { AlertEvent } from "../types/api";

interface ToastItem {
  id: string;
  zoneId: string;
  zoneLabel: string;
  actionLabel: "Entry" | "Exit";
  severity: string;
  count: number;
  createdAt: number;
  updatedAt: number;
  remainingMs: number;
  paused: boolean;
}

const AUTO_DISMISS_MS = 1000;
const COALESCE_WINDOW_MS = 2000;
const MAX_VISIBLE_TOASTS = 3;

function getSeverityClasses(severity: string): string {
  const normalized = severity.toLowerCase();
  if (normalized === "high") {
    return "border-red-300/80 bg-red-50/70 text-red-950 backdrop-blur-md";
  }
  if (normalized === "medium") {
    return "border-amber-300/80 bg-amber-50/70 text-amber-950 backdrop-blur-md";
  }
  return "border-slate-200/80 bg-white/70 text-slate-900 backdrop-blur-md";
}

function formatRelativeTime(timestampMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 5) {
    return "Just now";
  }
  if (diffSec < 60) {
    return `${diffSec}s ago`;
  }
  const diffMin = Math.floor(diffSec / 60);
  return `${diffMin}m ago`;
}

export function AlertToastHost(): JSX.Element {
  const { subscribeAlert } = useSocket();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const nextIdRef = useRef<number>(1);

  const dismissToast = useCallback((id: string): void => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAlert((event: AlertEvent) => {
      const now = Date.now();
      setNowMs(now);

      setToasts((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.zoneId === event.zoneId &&
            now - item.updatedAt <= COALESCE_WINDOW_MS,
        );

        const actionLabel: "Entry" | "Exit" =
          event.actionType === "exit" ? "Exit" : "Entry";
        const zoneLabel = event.zoneName?.trim() || event.zoneId;

        if (existingIndex !== -1) {
          const updated = [...prev];
          const existing = updated[existingIndex];
          updated[existingIndex] = {
            ...existing,
            actionLabel,
            zoneLabel,
            severity: event.severity,
            count: existing.count + 1,
            updatedAt: now,
            remainingMs: AUTO_DISMISS_MS,
          };
          return updated;
        }

        const id = `toast-${nextIdRef.current++}`;
        const newToast: ToastItem = {
          id,
          zoneId: event.zoneId,
          zoneLabel,
          actionLabel,
          severity: event.severity,
          count: 1,
          createdAt: now,
          updatedAt: now,
          remainingMs: AUTO_DISMISS_MS,
          paused: false,
        };
        return [newToast, ...prev];
      });
    });

    return unsubscribe;
  }, [subscribeAlert]);

  useEffect(() => {
    const activeTimers: number[] = [];

    for (const toast of toasts) {
      if (!toast.paused) {
        const timerId = window.setTimeout(
          () => {
            dismissToast(toast.id);
          },
          Math.max(0, toast.remainingMs),
        );
        activeTimers.push(timerId);
      }
    }

    return () => {
      for (const timerId of activeTimers) {
        window.clearTimeout(timerId);
      }
    };
  }, [dismissToast, toasts]);

  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setToasts((prev) => prev.slice(1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [toasts.length]);

  const setHovered = (id: string, paused: boolean): void => {
    setToasts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paused } : item)),
    );
  };

  const visibleToasts = toasts.slice(0, MAX_VISIBLE_TOASTS);
  const hiddenCount = Math.max(0, toasts.length - MAX_VISIBLE_TOASTS);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          onMouseEnter={() => setHovered(toast.id, true)}
          onMouseLeave={() => setHovered(toast.id, false)}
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
              {formatRelativeTime(toast.updatedAt, nowMs)}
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

      {hiddenCount > 0 ? (
        <div className="pointer-events-auto self-end rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
          +{hiddenCount} more
        </div>
      ) : null}
    </div>
  );
}
