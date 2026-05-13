# Prompt: API Client (fetch wrapper)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). Auth store (02) must be done first.

---

## Task

Build a tiny fetch wrapper that:
1. Sends `credentials: 'include'` (HttpOnly cookie)
2. Auto-injects `x-company-id` header from the auth store
3. Auto-retries once via `/auth/protection` on 401, then clears auth if that fails
4. Parses JSON and throws on non-2xx with a typed `ApiError`

This is the single transport layer used by every TanStack Query mutation/query.

---

## Implementation Steps

- [x] **1.** Create `src/lib/api.ts`
- [x] **2.** Define and export the `ApiError` class (extends Error, holds `status` + `data`)
- [x] **3.** Build `rawRequest(path, opts)` — internal fetch helper that injects `Content-Type`, `credentials: 'include'`, and `x-company-id` from the auth store
- [x] **4.** Build the main `apiFetch<T>(path, opts)` function
- [x] **5.** Implement the 401 retry logic: on 401 (except when calling `/auth/protection` itself), call `/auth/protection`, if it succeeds set credentials + retry the original, else clear credentials
- [x] **6.** Parse JSON response and throw `ApiError` for non-2xx responses
- [x] **7.** Export the `api` convenience object with `get`, `post`, `patch`, `delete` methods

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [ ] In the browser dev tools, a request shows `Cookie: token=...` going out (after login) _(requires live login)_
- [ ] In the browser dev tools, a request shows `x-company-id` header going out _(requires live login)_
- [x] A failed login throws an `ApiError` that components can catch with `err instanceof ApiError` (used in `routes/login.tsx`, `cars/add.tsx`, `repairs/add.tsx`, `employees/add.tsx`)
- [ ] Hitting a 401 endpoint triggers exactly one extra request to `/auth/protection` _(requires browser network tab)_

---

## File: `src/lib/api.ts`

```ts
import { auth, setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth'
import type { RawAuthResponse } from '@/types'

const BASE_URL = '/api/'

export class ApiError extends Error {
  constructor(public status: number, public data: any, message?: string) {
    super(message ?? data?.error ?? `Request failed (${status})`)
    this.name = 'ApiError'
  }
}

interface RequestOpts extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipReauth?: boolean   // internal — set when calling /auth/protection itself
}

async function rawRequest(path: string, opts: RequestOpts = {}): Promise<Response> {
  const headers = new Headers(opts.headers)
  headers.set('Content-Type', 'application/json')

  // Inject x-company-id from auth store
  if (auth.companyId) headers.set('x-company-id', auth.companyId)

  return fetch(BASE_URL + path.replace(/^\//, ''), {
    ...opts,
    credentials: 'include',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  })
}

export async function apiFetch<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  let res = await rawRequest(path, opts)

  // 401 handler: try /auth/protection once, then retry
  if (res.status === 401 && !opts.skipReauth && path !== 'auth/protection') {
    const refreshRes = await rawRequest('auth/protection', { skipReauth: true })
    if (refreshRes.ok) {
      const raw = (await refreshRes.json()) as { data: RawAuthResponse } | RawAuthResponse
      const payload = (raw as any).data ?? raw
      setCredentials(toAuthResponse(payload))
      res = await rawRequest(path, opts)
    } else {
      clearCredentials()
    }
  }

  // Parse response body
  const text = await res.text()
  const data = text ? JSON.parse(text) : null

  if (!res.ok) {
    throw new ApiError(res.status, data, data?.error)
  }

  return data as T
}

// Convenience methods
export const api = {
  get:    <T = unknown>(path: string)               => apiFetch<T>(path, { method: 'GET' }),
  post:   <T = unknown>(path: string, body?: any)   => apiFetch<T>(path, { method: 'POST',   body }),
  patch:  <T = unknown>(path: string, body?: any)   => apiFetch<T>(path, { method: 'PATCH',  body }),
  delete: <T = unknown>(path: string)               => apiFetch<T>(path, { method: 'DELETE' }),
}
```

---

## Why

- Lighter than RTK Query — single ~60-line file replaces ~300 lines of RTK setup
- TanStack Query handles caching/invalidation; this just handles transport
- 401 handler still does the same auto-retry-then-logout flow as the old code
- Throws typed `ApiError` — components can `catch (err)` and check `err instanceof ApiError` for status/payload access
