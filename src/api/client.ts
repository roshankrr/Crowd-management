import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { config } from '../config';

const TOKEN_STORAGE_KEY = 'auth_token';
const SESSION_EXPIRED_KEY = 'auth_session_expired';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function consumeSessionExpiredFlag(): boolean {
  const expired = sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1';
  if (expired) {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  }
  return expired;
}

export const apiClient = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (requestConfig: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token) {
      requestConfig.headers.Authorization = `Bearer ${token}`;
    }
    return requestConfig;
  },
  (error: AxiosError) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      clearAuthToken();
      if (window.location.pathname !== '/login') {
        sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);
