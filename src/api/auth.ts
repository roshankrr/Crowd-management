import { config } from '../config';
import { MOCK_LOGIN_RESPONSE } from '../mocks/fixtures';
import { apiClient } from './client';
import type { LoginRequest, LoginResponse } from '../types/api';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function readToken(payload: unknown): string {
  if (!isRecord(payload)) {
    throw new Error('Invalid login response');
  }

  const directToken = payload.token ?? payload.accessToken ?? payload.access_token;
  if (typeof directToken === 'string' && directToken.length > 0) {
    return directToken;
  }

  if (isRecord(payload.data)) {
    const nestedToken = payload.data.token ?? payload.data.accessToken ?? payload.data.access_token;
    if (typeof nestedToken === 'string' && nestedToken.length > 0) {
      return nestedToken;
    }
  }

  throw new Error('Authentication token missing in response');
}

export async function loginRequest(credentials: LoginRequest): Promise<LoginResponse> {
  if (config.useMock) {
    return {
      ...MOCK_LOGIN_RESPONSE,
      user: {
        id: 'demo-user-1',
        email: credentials.email || 'demo@kloudspot.local',
        role: 'admin',
      },
    };
  }

  const { data } = await apiClient.post<unknown>('/api/auth/login', credentials);
  const token = readToken(data);

  let user: LoginResponse['user'];
  if (isRecord(data) && isRecord(data.user)) {
    const rawUser = data.user;
    if (typeof rawUser.id === 'string' && typeof rawUser.email === 'string') {
      user = {
        id: rawUser.id,
        email: rawUser.email,
        role: typeof rawUser.role === 'string' ? rawUser.role : undefined,
      };
    }
  }

  return { token, user };
}
