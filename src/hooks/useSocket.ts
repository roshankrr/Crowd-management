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
import { io, type Socket } from 'socket.io-client';
import { config } from '../config';
import { SOCKET_EVENTS } from '../constants/socketEvents';
import type { AlertEvent, LiveOccupancyEvent } from '../types/api';
import { useAuth } from './useAuth';

type AlertListener = (event: AlertEvent) => void;
type LiveOccupancyListener = (event: LiveOccupancyEvent) => void;

export interface SocketContextValue {
  isConnected: boolean;
  isReconnecting: boolean;
  reconnectCount: number;
  subscribeAlert: (listener: AlertListener) => () => void;
  subscribeLiveOccupancy: (listener: LiveOccupancyListener) => () => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeAlertEvent(payload: unknown): AlertEvent | null {
  if (!isRecord(payload)) {
    return null;
  }

  const siteId =
    typeof payload.siteId === 'string'
      ? payload.siteId
      : typeof payload.site_id === 'string'
        ? payload.site_id
        : '';

  const zoneId =
    typeof payload.zoneId === 'string'
      ? payload.zoneId
      : typeof payload.zone_id === 'string'
        ? payload.zone_id
        : '';

  if (!siteId || !zoneId) {
    return null;
  }

  const rawAction = payload.actionType ?? payload.action ?? payload.type;
  const actionType: 'entry' | 'exit' = rawAction === 'exit' ? 'exit' : 'entry';

  const zoneName =
    typeof payload.zoneName === 'string'
      ? payload.zoneName
      : typeof payload.zone_name === 'string'
        ? payload.zone_name
        : undefined;

  const severity = typeof payload.severity === 'string' ? payload.severity : 'low';

  return {
    actionType,
    zoneId,
    zoneName,
    siteId,
    severity,
  };
}

function readFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function normalizeLiveOccupancyEvent(payload: unknown): LiveOccupancyEvent | null {
  if (!isRecord(payload)) {
    return null;
  }

  const source = isRecord(payload.data) && payload.occupancy === undefined ? payload.data : payload;

  const siteId =
    typeof source.siteId === 'string'
      ? source.siteId
      : typeof source.site_id === 'string'
        ? source.site_id
        : typeof source.site === 'string'
          ? source.site
          : '';

  const rawOccupancy = readFiniteNumber(
    source.occupancy ??
      source.liveOccupancy ??
      source.siteOccupancy ??
      source.totalOccupancy ??
      source.currentOccupancy ??
      source.count ??
      source.value ??
      source.total,
  );

  if (!siteId || rawOccupancy === null) {
    return null;
  }

  const zoneId =
    typeof source.zoneId === 'string'
      ? source.zoneId
      : typeof source.zone_id === 'string'
        ? source.zone_id
        : undefined;

  const floorId =
    typeof source.floorId === 'string'
      ? source.floorId
      : typeof source.floor_id === 'string'
        ? source.floor_id
        : undefined;

  const timestamp =
    readFiniteNumber(source.timestamp ?? source.utc) ?? undefined;

  return {
    siteId,
    zoneId,
    floorId,
    occupancy: rawOccupancy,
    timestamp,
  };
}

export interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps): JSX.Element {
  const { token } = useAuth();
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);
  const [reconnectCount, setReconnectCount] = useState<number>(0);

  const alertListenersRef = useRef<Set<AlertListener>>(new Set());
  const occupancyListenersRef = useRef<Set<LiveOccupancyListener>>(new Set());
  const hasConnectedOnceRef = useRef<boolean>(false);

  useEffect(() => {
    if (!token) {
      hasConnectedOnceRef.current = false;
      return;
    }

    if (config.useMock) {
      setIsConnected(true);
      setIsReconnecting(false);

      const alertTimer = window.setTimeout(() => {
        alertListenersRef.current.forEach((listener) =>
          listener({
            actionType: 'entry',
            zoneId: 'z-main',
            zoneName: 'Main Atrium',
            siteId: '11111111-1111-4111-8111-111111111111',
            severity: 'medium',
          }),
        );
      }, 1500);

      const occupancyTimer = window.setTimeout(() => {
        occupancyListenersRef.current.forEach((listener) =>
          listener({
            siteId: '11111111-1111-4111-8111-111111111111',
            occupancy: 212,
            timestamp: Date.now(),
          }),
        );
      }, 2200);

      return () => {
        window.clearTimeout(alertTimer);
        window.clearTimeout(occupancyTimer);
        setIsConnected(false);
        setIsReconnecting(false);
      };
    }

    if (!config.socketUrl) {
      hasConnectedOnceRef.current = false;
      return;
    }

    const socket: Socket = io(config.socketUrl, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30_000,
      randomizationFactor: 0.5,
    });

    const handleConnect = (): void => {
      setIsConnected(true);
      setIsReconnecting(false);
      if (hasConnectedOnceRef.current) {
        setReconnectCount((prev) => prev + 1);
      }
      hasConnectedOnceRef.current = true;
    };

    const handleDisconnect = (): void => {
      setIsConnected(false);
      if (hasConnectedOnceRef.current) {
        setIsReconnecting(true);
      }
    };

    const handleConnectError = (): void => {
      setIsConnected(false);
      setIsReconnecting(true);
    };

    const handleAlert = (payload: unknown): void => {
      const normalized = normalizeAlertEvent(payload);
      if (!normalized) {
        return;
      }
      alertListenersRef.current.forEach((listener) => listener(normalized));
    };

    const handleLiveOccupancy = (payload: unknown): void => {
      const normalized = normalizeLiveOccupancyEvent(payload);
      if (!normalized) {
        return;
      }
      occupancyListenersRef.current.forEach((listener) => listener(normalized));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on(SOCKET_EVENTS.EVENT_ALERT, handleAlert);
    socket.on(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY, handleLiveOccupancy);
    socket.on(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_CAMEL, handleLiveOccupancy);
    socket.on(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_SNAKE, handleLiveOccupancy);
    socket.on(SOCKET_EVENTS.EVENT_OCCUPANCY, handleLiveOccupancy);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off(SOCKET_EVENTS.EVENT_ALERT, handleAlert);
      socket.off(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY, handleLiveOccupancy);
      socket.off(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_CAMEL, handleLiveOccupancy);
      socket.off(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_SNAKE, handleLiveOccupancy);
      socket.off(SOCKET_EVENTS.EVENT_OCCUPANCY, handleLiveOccupancy);
      socket.disconnect();
      hasConnectedOnceRef.current = false;
      setIsConnected(false);
      setIsReconnecting(false);
    };
  }, [token]);

  const subscribeAlert = useCallback((listener: AlertListener): (() => void) => {
    alertListenersRef.current.add(listener);
    return () => {
      alertListenersRef.current.delete(listener);
    };
  }, []);

  const subscribeLiveOccupancy = useCallback((listener: LiveOccupancyListener): (() => void) => {
    occupancyListenersRef.current.add(listener);
    return () => {
      occupancyListenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo<SocketContextValue>(
    () => ({
      isConnected: token ? isConnected : false,
      isReconnecting: token ? isReconnecting : false,
      reconnectCount,
      subscribeAlert,
      subscribeLiveOccupancy,
    }),
    [isConnected, isReconnecting, reconnectCount, subscribeAlert, subscribeLiveOccupancy, token],
  );

  return createElement(SocketContext.Provider, { value }, children);
}

export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
