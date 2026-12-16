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
import type { AlertEvent, LiveOccupancyEvent } from '../types/api';
import { useAuth } from './useAuth';

// Both event names must be confirmed against the server before submission.
export const SOCKET_EVENTS = {
  EVENT_ALERT: 'alert',
  EVENT_LIVE_OCCUPANCY: 'live occupancy',
  EVENT_LIVE_OCCUPANCY_CAMEL: 'liveOccupancy',
} as const;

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

    const handleAlert = (payload: AlertEvent): void => {
      alertListenersRef.current.forEach((listener) => listener(payload));
    };

    const handleLiveOccupancy = (payload: LiveOccupancyEvent): void => {
      occupancyListenersRef.current.forEach((listener) => listener(payload));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on(SOCKET_EVENTS.EVENT_ALERT, handleAlert);
    socket.on(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY, handleLiveOccupancy);
    socket.on(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_CAMEL, handleLiveOccupancy);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off(SOCKET_EVENTS.EVENT_ALERT, handleAlert);
      socket.off(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY, handleLiveOccupancy);
      socket.off(SOCKET_EVENTS.EVENT_LIVE_OCCUPANCY_CAMEL, handleLiveOccupancy);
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
