import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getToken } from '@/lib/session';

function isLanIp(host: string) {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) && !/^127\./.test(host);
}

function hostFromExpo(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.experienceUrl?.replace(/^[a-z]+:\/\//, '') ??
    null;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  // Tunnel hosts (*.exp.direct) are not your API — only use real LAN IPs
  if (!host || !isLanIp(host)) return null;
  return host;
}

function defaultApiUrl() {
  const lan = hostFromExpo();
  if (lan) return `http://${lan}:3001`;
  // Android emulator reaches host machine via 10.0.2.2
  if (Platform.OS === 'android') return 'http://10.0.2.2:3001';
  return 'http://localhost:3001';
}

export function apiBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '').trim();
  const envIsLan = !!fromEnv && isLanIp(fromEnv.replace(/^https?:\/\//, '').split(':')[0] ?? '');

  // Prefer explicit LAN URL from .env (most reliable on phones)
  if (envIsLan && fromEnv) return fromEnv.replace(/\/$/, '');

  if (Platform.OS !== 'web') {
    const lan = hostFromExpo();
    if (lan) return `http://${lan}:3001`;
    if (Platform.OS === 'android') return 'http://10.0.2.2:3001';
  }

  return fromEnv?.replace(/\/$/, '') || defaultApiUrl();
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (init.body) headers['Content-Type'] = 'application/json';

  if (init.auth !== false) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const url = `${apiBaseUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method,
      body: init.body,
      headers,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'network error';
    throw new ApiError(0, `Cannot reach API at ${url} (${detail})`);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      throw new ApiError(response.status, `Bad response from API (${response.status})`);
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}
