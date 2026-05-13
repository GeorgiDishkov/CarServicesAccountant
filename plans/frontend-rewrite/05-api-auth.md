# Prompt: Auth API Hooks (TanStack Query)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). API Client (03) must be done first.

---

## Task

Build TanStack Query mutations for login/register/logout. The `/auth/protection` endpoint is handled by `TokenRenewer` (file 04) — it doesn't need a hook here.

---

## Implementation Steps

- [x] **1.** Create `src/features/api/auth.ts`
- [x] **2.** Implement `useLoginEmployer()` — `POST /auth/login`, calls `setCredentials` on success
- [x] **3.** Implement `useLoginCompany()` — `POST /auth/login/company`, calls `setCredentials` on success
- [x] **4.** Implement `useRegisterEmployer()` — `POST /auth/register` (does NOT auto-set credentials; it's typically called by an admin for someone else)
- [x] **5.** Implement `useRegisterCompany()` — `POST /auth/register/company`, calls `setCredentials` on success
- [x] **6.** Implement `useLogout()` — `POST /auth/logout`, on success calls `clearCredentials()` and `queryClient.clear()`
- [x] **7.** Each mutation returns the raw backend response so callers can inspect it; the auth store side-effect happens inside the mutation

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [x] After `loginEmployer.mutateAsync(...)`, `auth.user` is populated and `isInitialized` is `true` — code-verified: mutationFn calls `setCredentials(toAuthResponse(payload))` on success
- [x] After `logout.mutateAsync()`, `auth.user` is `null` and all cached queries are wiped — code-verified: `onSuccess` calls `clearCredentials()` + `qc.clear()`
- [x] Calling a mutation returns the typed result (e.g. `RawAuthResponse`) — TS infers correctly (consumers in `login.tsx` and `employees/add.tsx` use the typed result)
- [ ] On a 401 from a non-auth endpoint, the api client triggers the protection retry _(requires browser end-to-end)_

---

## File: `src/features/api/auth.ts`

```ts
import { createMutation, useQueryClient } from '@tanstack/solid-query'
import { api } from '@/lib/api'
import { setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth'
import type { LoginPayload, RawAuthResponse } from '@/types'

// Backend response is either `{ data: RawAuthResponse }` or raw — normalize.
function unwrap(res: any): RawAuthResponse {
  return res?.data ?? res
}

// ── Login (employer) ──────────────────────────
export function useLoginEmployer() {
  return createMutation(() => ({
    mutationFn: async (body: LoginPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/login', body)
      const payload = unwrap(res)
      setCredentials(toAuthResponse(payload))
      return payload
    },
  }))
}

// ── Login (company) ───────────────────────────
export function useLoginCompany() {
  return createMutation(() => ({
    mutationFn: async (body: LoginPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/login/company', body)
      const payload = unwrap(res)
      setCredentials(toAuthResponse(payload))
      return payload
    },
  }))
}

// ── Register (employer) ───────────────────────
interface RegisterEmployerPayload {
  email: string
  username: string
  password: string
  rePassword: string
  phoneNumber: string
  role: string
  companyID: string
}

export function useRegisterEmployer() {
  return createMutation(() => ({
    mutationFn: (body: RegisterEmployerPayload) =>
      api.post<{ data: RawAuthResponse }>('auth/register', body),
  }))
}

// ── Register (company) ────────────────────────
interface RegisterCompanyPayload {
  email: string
  username: string
  password: string
  rePassword: string
}

export function useRegisterCompany() {
  return createMutation(() => ({
    mutationFn: async (body: RegisterCompanyPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/register/company', body)
      const payload = unwrap(res)
      setCredentials(toAuthResponse(payload))
      return payload
    },
  }))
}

// ── Logout ────────────────────────────────────
export function useLogout() {
  const qc = useQueryClient()

  return createMutation(() => ({
    mutationFn: () => api.post<void>('auth/logout'),
    onSuccess: () => {
      clearCredentials()
      qc.clear()   // wipe all cached queries
    },
  }))
}
```

---

## Usage Example (in LoginPage)

```tsx
const loginEmployer = useLoginEmployer()

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  try {
    await loginEmployer.mutateAsync({ email: email(), password: password() })
    navigate('/')
  } catch (err) {
    setError(err instanceof ApiError ? err.message : 'Грешка')
  }
}

// Loading state: loginEmployer.isPending
// Error state:   loginEmployer.error
```

---

## Why

- TanStack Query gives us request status (`isPending`, `isError`, `error`) without writing a single line of state code
- `qc.clear()` on logout wipes ALL cached queries — clean slate for next user
- The mutation functions update the auth store as a side effect — components don't need to dispatch anything extra
