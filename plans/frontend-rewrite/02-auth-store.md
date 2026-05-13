# Prompt: Auth Store (Solid `createStore`)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). Foundation (00) and Types (01) must be done first.

---

## Task

Replace the old Redux auth slice with a SolidJS store. The token still lives in the HttpOnly cookie — the store only holds user metadata for rendering and for injecting `x-company-id`.

---

## Implementation Steps

- [x] **1.** Create `src/stores/auth.ts`
- [x] **2.** Define `AuthState` shape: `user`, `companyId`, `isCompany`, `cashBoxId`, `isInitialized`
- [x] **3.** Initialize the store with `createStore` (initial: all null/false, `isInitialized: false`)
- [x] **4.** Export the readonly `auth` object (the state itself)
- [x] **5.** Implement `setCredentials(payload)` — sets all fields and flips `isInitialized: true`
- [x] **6.** Implement `clearCredentials()` — resets all fields but flips `isInitialized: true` (we know user is logged out)
- [x] **7.** Implement `toAuthResponse(raw)` — normalizes the backend `RawAuthResponse` (handles both `_id`/`id` and nested `company` object)
- [x] **8.** Export selectors: `selectIsAuthenticated`, `selectCompanyId`, `selectCashBoxId`, `selectIsInitialized`, `selectIsCompany`, `selectCurrentUser`

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [x] `setCredentials` flips `isInitialized` from false to true (code-verified)
- [x] `clearCredentials` keeps `isInitialized: true` so protected routes know to redirect (code-verified)
- [x] No token field exists anywhere in the store — `AuthState` interface has no `token` field
- [x] Selector access pattern works in components — used in `Sidebar.tsx`, `Header.tsx`, `(protected).tsx`; all compile and render

---

## File: `src/stores/auth.ts`

```ts
import { createStore } from 'solid-js/store'
import type { AuthUser, RawAuthResponse, AuthResponse } from '../types'

interface AuthState {
  user:          AuthUser | null
  companyId:     string | null
  isCompany:     boolean
  cashBoxId:     string | null
  isInitialized: boolean   // false until first /auth/protection resolves
}

const [authState, setAuthState] = createStore<AuthState>({
  user:          null,
  companyId:     null,
  isCompany:     false,
  cashBoxId:     null,
  isInitialized: false,
})

export const auth = authState

export function setCredentials(payload: AuthResponse) {
  setAuthState({
    user:          payload.user,
    companyId:     payload.companyId,
    isCompany:     payload.isCompany,
    cashBoxId:     payload.cashBoxId ?? null,
    isInitialized: true,
  })
}

export function clearCredentials() {
  setAuthState({
    user:          null,
    companyId:     null,
    isCompany:     false,
    cashBoxId:     null,
    isInitialized: true,  // initialized: we know the user is NOT logged in
  })
}

// Helper: normalize the raw backend shape into AuthResponse
export function toAuthResponse(raw: RawAuthResponse): AuthResponse {
  const isCompany = raw.role === 'company' || !!raw.company

  const user: AuthUser = {
    id:        raw.id ?? raw._id ?? '',
    username:  raw.username,
    email:     raw.email,
    role:      raw.role,
    companyId: raw.companyId ?? raw.company?.id ?? '',
  }

  return {
    user,
    companyId: raw.companyId ?? raw.company?.id ?? '',
    isCompany,
    cashBoxId: raw.cashBoxId ?? null,
  }
}

// Derived selectors — Solid stores auto-track, so these are just getters
export const selectIsAuthenticated = () => !!authState.user
export const selectCompanyId       = () => authState.companyId
export const selectCashBoxId       = () => authState.cashBoxId
export const selectIsInitialized   = () => authState.isInitialized
export const selectIsCompany       = () => authState.isCompany
export const selectCurrentUser     = () => authState.user
```

---

## Usage in Components

```tsx
import { auth, selectIsAuthenticated } from '@/stores/auth'

function Example() {
  // Direct property access — fine-grained reactivity
  return (
    <Show when={auth.user}>
      <p>Hello, {auth.user!.username}</p>
    </Show>
  )

  // Or use selectors — they re-run only when accessed property changes
  return <p>Logged in: {selectIsAuthenticated() ? 'yes' : 'no'}</p>
}
```

---

## Why (improvements over Redux)

- No reducers, no action creators, no `useDispatch`/`useSelector` boilerplate
- Solid store IS the source of truth — direct property access (`auth.user`) is reactive
- Tree-shaking friendly: only the parts of the store a component reads are tracked
- Same conceptual model (immutable updates via setter) without Redux ceremony
