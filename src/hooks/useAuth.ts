import { useCallback, useSyncExternalStore } from 'react';
import { loginRequest } from '../api/auth';
import { clearAuthToken, getAuthToken, setAuthToken } from '../api/client';
import type { LoginRequest, LoginResponse } from '../types/api';

export interface AuthState {
  token: string | null;
  user: LoginResponse['user'] | null;
}

let authState: AuthState = {
  token: getAuthToken(),
  user: null,
};

const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AuthState {
  return authState;
}

export interface UseAuthResult {
  token: string | null;
  user: LoginResponse['user'] | null;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

export function useAuth(): UseAuthResult {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const login = useCallback(async (credentials: LoginRequest): Promise<void> => {
    const response = await loginRequest(credentials);
    setAuthToken(response.token);
    authState = {
      token: response.token,
      user: response.user ?? null,
    };
    emitChange();
  }, []);

  const logout = useCallback((): void => {
    clearAuthToken();
    authState = {
      token: null,
      user: null,
    };
    emitChange();
  }, []);

  return {
    token: state.token,
    user: state.user,
    isAuthenticated: Boolean(state.token),
    login,
    logout,
  };
}
