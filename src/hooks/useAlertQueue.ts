import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AlertEvent } from '../types/api';
import { useSite } from './useSite';
import { useSocket } from './useSocket';

export interface AlertToastItem {
  id: string;
  zoneId: string;
  zoneLabel: string;
  actionLabel: 'Entry' | 'Exit';
  severity: string;
  count: number;
  updatedAt: number;
  remainingMs: number;
  paused: boolean;
}

export interface AlertFeedItem {
  id: string;
  zoneId: string;
  zoneLabel: string;
  actionLabel: 'Entry' | 'Exit';
  severity: string;
  timestamp: number;
}

export interface AlertQueueContextValue {
  visibleToasts: AlertToastItem[];
  feedItems: AlertFeedItem[];
  dismissToast: (id: string) => void;
  dismissLatestToast: () => void;
  setToastPaused: (id: string, paused: boolean) => void;
  clearFeed: () => void;
}

const AUTO_DISMISS_MS = 1000;
const COALESCE_WINDOW_MS = 2000;
const BATCH_WINDOW_MS = 250;
const MAX_VISIBLE_TOASTS = 3;
const MAX_FEED_ITEMS = 50;

const AlertQueueContext = createContext<AlertQueueContextValue | null>(null);

export interface AlertQueueProviderProps {
  children: ReactNode;
}

export function AlertQueueProvider({ children }: AlertQueueProviderProps): JSX.Element {
  const { selectedSite } = useSite();
  const { subscribeAlert } = useSocket();

  const [toasts, setToasts] = useState<AlertToastItem[]>([]);
  const [feedItems, setFeedItems] = useState<AlertFeedItem[]>([]);

  const pendingRef = useRef<AlertEvent[]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const nextIdRef = useRef<number>(1);
  const selectedSiteId = selectedSite?.id ?? null;

  const dismissToast = useCallback((id: string): void => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissLatestToast = useCallback((): void => {
    setToasts((prev) => prev.slice(1));
  }, []);

  const setToastPaused = useCallback((id: string, paused: boolean): void => {
    setToasts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paused } : item)),
    );
  }, []);

  const clearFeed = useCallback((): void => {
    setFeedItems([]);
  }, []);

  useEffect(() => {
    pendingRef.current = [];
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    setToasts([]);
    setFeedItems([]);
  }, [selectedSiteId]);

  useEffect(() => {
    const flushBatch = (): void => {
      flushTimerRef.current = null;
      const batch = pendingRef.current;
      if (batch.length === 0) {
        return;
      }
      pendingRef.current = [];

      const now = Date.now();

      setFeedItems((prev) => {
        const incoming: AlertFeedItem[] = batch.map((event) => ({
          id: `feed-${nextIdRef.current++}`,
          zoneId: event.zoneId,
          zoneLabel: event.zoneName?.trim() || event.zoneId,
          actionLabel: event.actionType === 'exit' ? 'Exit' : 'Entry',
          severity: event.severity,
          timestamp: now,
        }));
        return [...incoming.reverse(), ...prev].slice(0, MAX_FEED_ITEMS);
      });

      setToasts((prev) => {
        let next = [...prev];
        for (const event of batch) {
          const actionLabel: 'Entry' | 'Exit' = event.actionType === 'exit' ? 'Exit' : 'Entry';
          const zoneLabel = event.zoneName?.trim() || event.zoneId;
          const existingIndex = next.findIndex(
            (item) =>
              item.zoneId === event.zoneId && now - item.updatedAt <= COALESCE_WINDOW_MS,
          );

          if (existingIndex !== -1) {
            const existing = next[existingIndex];
            next[existingIndex] = {
              ...existing,
              actionLabel,
              zoneLabel,
              severity: event.severity,
              count: existing.count + 1,
              updatedAt: now,
              remainingMs: AUTO_DISMISS_MS,
            };
          } else {
            next = [
              {
                id: `toast-${nextIdRef.current++}`,
                zoneId: event.zoneId,
                zoneLabel,
                actionLabel,
                severity: event.severity,
                count: 1,
                updatedAt: now,
                remainingMs: AUTO_DISMISS_MS,
                paused: false,
              },
              ...next,
            ];
          }
        }
        return next.slice(0, MAX_VISIBLE_TOASTS);
      });
    };

    const unsubscribe = subscribeAlert((event: AlertEvent) => {
      if (!selectedSiteId || event.siteId !== selectedSiteId) {
        return;
      }
      pendingRef.current.push(event);
      if (flushTimerRef.current === null) {
        flushTimerRef.current = window.setTimeout(flushBatch, BATCH_WINDOW_MS);
      }
    });

    return () => {
      unsubscribe();
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    };
  }, [selectedSiteId, subscribeAlert]);

  useEffect(() => {
    const timers: number[] = [];
    for (const toast of toasts) {
      if (!toast.paused) {
        timers.push(
          window.setTimeout(() => {
            dismissToast(toast.id);
          }, Math.max(0, toast.remainingMs)),
        );
      }
    }
    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, [dismissToast, toasts]);

  const value = useMemo<AlertQueueContextValue>(
    () => ({
      visibleToasts: toasts.slice(0, MAX_VISIBLE_TOASTS),
      feedItems,
      dismissToast,
      dismissLatestToast,
      setToastPaused,
      clearFeed,
    }),
    [clearFeed, dismissLatestToast, dismissToast, feedItems, setToastPaused, toasts],
  );

  return createElement(AlertQueueContext.Provider, { value }, children);
}

export function useAlertQueue(): AlertQueueContextValue {
  const context = useContext(AlertQueueContext);
  if (!context) {
    throw new Error('useAlertQueue must be used within an AlertQueueProvider');
  }
  return context;
}
