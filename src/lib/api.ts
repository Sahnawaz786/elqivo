import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getToken } from '@/lib/session';

function isLanIp(host: string) {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) && !/^127\./.test(host);
}

function hostFromExpo(): string | null {
  const legacy = Constants as typeof Constants & {
    manifest2?: { extra?: { expoClient?: { hostUri?: string } } };
    manifest?: { debuggerHost?: string };
  };
  const hostUri =
    Constants.expoConfig?.hostUri ??
    legacy.manifest2?.extra?.expoClient?.hostUri ??
    legacy.manifest?.debuggerHost ??
    Constants.experienceUrl?.replace(/^[a-z]+:\/\//, '') ??
    null;
  if (!hostUri) return null;
  const host = String(hostUri).split(':')[0];
  // Tunnel hosts (*.exp.direct) are not your API — only use real LAN IPs
  if (!host || !isLanIp(host)) return null;
  return host;
}

function envApiUrl() {
  return process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '').trim() || null;
}

/**
 * Resolve API base URL for the current device.
 * Prefer Expo's live LAN host so phone login keeps working when the PC Wi‑Fi IP changes.
 */
export function apiBaseUrl() {
  const liveLan = hostFromExpo();
  if (liveLan) return `http://${liveLan}:3001`;

  const fromEnv = envApiUrl();
  if (fromEnv) {
    const host = fromEnv.replace(/^https?:\/\//, '').split(':')[0] ?? '';
    // On a physical phone, localhost/127 points at the phone itself — ignore those.
    if (Platform.OS !== 'web' && (host === 'localhost' || host === '127.0.0.1')) {
      // fall through
    } else {
      return fromEnv;
    }
  }

  if (Platform.OS === 'android') return 'http://10.0.2.2:3001';
  return 'http://localhost:3001';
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
