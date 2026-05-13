import { auth, setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth';
import type { RawAuthResponse } from '@/types';

const BASE_URL = '/api/';

export class ApiError extends Error {
  constructor(public status: number, public data: any, message?: string) {
    super(message ?? data?.error ?? `Request failed (${status})`);
    this.name = 'ApiError';
  }
}

interface RequestOpts extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Internal flag — set when calling /auth/protection itself to avoid loops. */
  skipReauth?: boolean;
}

async function rawRequest(path: string, opts: RequestOpts = {}): Promise<Response> {
  const headers = new Headers(opts.headers);
  if (opts.body !== undefined) headers.set('Content-Type', 'application/json');

  // Inject x-company-id from auth store on every request
  if (auth.companyId) headers.set('x-company-id', auth.companyId);

  return fetch(BASE_URL + path.replace(/^\//, ''), {
    ...opts,
    credentials: 'include',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}

export async function apiFetch<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  let res = await rawRequest(path, opts);

  // 401 handler — auto-retry once via /auth/protection
  if (res.status === 401 && !opts.skipReauth && !path.startsWith('auth/protection')) {
    const refresh = await rawRequest('auth/protection', { skipReauth: true });
    if (refresh.ok) {
      const raw = (await refresh.json()) as { data: RawAuthResponse } | RawAuthResponse;
      const payload = (raw as any).data ?? raw;
      setCredentials(toAuthResponse(payload));
      res = await rawRequest(path, opts);
    } else {
      clearCredentials();
    }
  }

  // Parse + throw on non-2xx
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(res.status, data, data?.error);
  }

  return data as T;
}

export const api = {
  get:    <T = unknown>(path: string)                      => apiFetch<T>(path, { method: 'GET' }),
  post:   <T = unknown>(path: string, body?: unknown)      => apiFetch<T>(path, { method: 'POST',  body }),
  patch:  <T = unknown>(path: string, body?: unknown)      => apiFetch<T>(path, { method: 'PATCH', body }),
  delete: <T = unknown>(path: string)                      => apiFetch<T>(path, { method: 'DELETE' }),
};
