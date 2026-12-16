export interface AppConfig {
  readonly apiBaseUrl: string;
  readonly socketUrl: string;
  readonly useMock: boolean;
}

const rawApiBaseUrl: string = import.meta.env.VITE_API_BASE_URL ?? '';
const apiBaseUrl: string = rawApiBaseUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '');

const rawSocketUrl: string = import.meta.env.VITE_SOCKET_URL ?? '';
const socketUrl: string = rawSocketUrl.trim().replace(/\/+$/, '') || apiBaseUrl;

const useMock: boolean = String(import.meta.env.VITE_USE_MOCK ?? '').toLowerCase() === 'true';

export const config: AppConfig = {
  apiBaseUrl,
  socketUrl,
  useMock,
};
