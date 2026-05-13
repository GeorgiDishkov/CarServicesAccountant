# Prompt: Routing + ProtectedRoute + TokenRenewer

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). Foundation (00), Types (01), Auth Store (02), API Client (03) must be done first.

---

## Task

Wire up SolidStart's file-based routing. Create the protected route group, the auth guard, and the token renewer that hydrates the session on page load.

---

## Implementation Steps

- [ ] **1.** Create `src/features/auth/TokenRenewer.tsx`
- [ ] **2.** Inside it: `onMount` calls `/auth/protection` once, then `setInterval` every 14 minutes
- [ ] **3.** On success → `setCredentials(toAuthResponse(payload))`; on failure → `clearCredentials()`
- [ ] **4.** `onCleanup` clears the interval
- [ ] **5.** Wire `<TokenRenewer />` into `app.tsx` (already done by 00-foundation, but verify)
- [ ] **6.** Create `src/routes/(protected).tsx` — the layout route file
- [ ] **7.** Inside it: nested `<Show>` — outer waits for `isInitialized`, inner redirects to `/login` if not authenticated, else renders `<MainLayout>{children}</MainLayout>`
- [ ] **8.** Create the `src/routes/(protected)/` folder with placeholder files: `index.tsx`, `dashboard.tsx`, `cars/add.tsx`, `repairs/index.tsx`, `repairs/add.tsx`, `payments.tsx`, `reports.tsx`, `employees/index.tsx`, `employees/add.tsx`
- [ ] **9.** Each placeholder exports a default component that just renders something (real implementations come from later prompts)

---

## Verification

- [ ] `/login` accessible without auth (returns the login route)
- [ ] `/` redirects to `/login` when not authenticated
- [ ] `/` does NOT flash-redirect on first load — it renders nothing until `/auth/protection` resolves
- [ ] After logging in, refreshing `/` keeps the session (the TokenRenewer hydrates from the cookie)
- [ ] `MainLayout` does NOT mount on the `/login` route
- [ ] Route group `(protected)` does not appear in the URL

---

## File: `src/features/auth/TokenRenewer.tsx`

Mounted at root in `app.tsx` (already wired in foundation). Calls `/auth/protection` on mount, then polls every 14 minutes.

```tsx
import { createEffect, onMount, onCleanup } from 'solid-js'
import { api } from '@/lib/api'
import { setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth'
import type { RawAuthResponse } from '@/types'

const FOURTEEN_MIN = 14 * 60 * 1000

async function renew() {
  try {
    const res = await api.get<{ data: RawAuthResponse } | RawAuthResponse>('auth/protection')
    const payload = (res as any).data ?? res
    setCredentials(toAuthResponse(payload))
  } catch {
    clearCredentials()
  }
}

export function TokenRenewer() {
  let intervalId: number | undefined

  onMount(() => {
    void renew()
    intervalId = window.setInterval(renew, FOURTEEN_MIN)
  })

  onCleanup(() => {
    if (intervalId) clearInterval(intervalId)
  })

  return null
}
```

---

## File: `src/routes/(protected).tsx` (layout route)

This is a **layout route** — it wraps all routes inside the `(protected)` folder. The parens make it a route group: the folder name doesn't appear in URLs. Children render inside `<MainLayout>`.

```tsx
import { Show, type ParentProps } from 'solid-js'
import { Navigate, useLocation } from '@solidjs/router'
import { auth, selectIsAuthenticated, selectIsInitialized } from '@/stores/auth'
import { MainLayout } from '@/layouts/MainLayout'

export default function ProtectedLayout(props: ParentProps) {
  const location = useLocation()

  return (
    <Show
      when={selectIsInitialized()}
      fallback={null /* still checking cookie — render nothing to avoid flash redirect */}
    >
      <Show
        when={selectIsAuthenticated()}
        fallback={<Navigate href="/login" state={{ from: location.pathname }} />}
      >
        <MainLayout>{props.children}</MainLayout>
      </Show>
    </Show>
  )
}
```

---

## Folder Structure for File-Based Routes

Create these empty files (each prompt for a page will fill them in):

```
src/routes/
  login.tsx                       # public
  style-guide.tsx                 # public
  (protected).tsx                 # layout — wraps everything below
  (protected)/
    index.tsx                     # /
    dashboard.tsx                 # /dashboard
    cars/
      add.tsx                     # /cars/add
    repairs/
      index.tsx                   # /repairs
      add.tsx                     # /repairs/add
    payments.tsx                  # /payments
    reports.tsx                   # /reports
    employees/
      index.tsx                   # /employees
      add.tsx                     # /employees/add
```

> **SolidStart routing notes:**
> - File-based: filename = URL segment
> - `(name)` folder = route group (folder name doesn't appear in URL, but allows shared layout)
> - `(name).tsx` at same level as group folder = layout route for that group
> - `index.tsx` = the index of its folder
> - `<FileRoutes />` in `app.tsx` auto-mounts all routes

---

## Why (improvements over React Router)

- **Zero config routing** — drop a file in `src/routes/`, it's a route
- **Layout routes** are first-class — the protected layout exists as a single file, not nested `<Route>` JSX
- **SSR-ready** — every page can opt into server-side rendering for free
- **Smaller bundle** — Solid Router is ~5kb vs React Router's ~15kb
