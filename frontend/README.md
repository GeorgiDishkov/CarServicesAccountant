# Car Services Frontend

SolidJS + SolidStart + TanStack Solid Query + SASS Modules + Lucide-Solid.

Phase 2 status: foundation + auth + login page + throwaway home — runnable end-to-end against the backend.

---

## Quick start

```bash
# 1. Install
npm install

# 2. Run dev server
npm run dev      # serves on http://localhost:3000

# 3. The dev proxy forwards /api/* → http://localhost:3005 (backend).
#    Make sure the backend is running:
cd ../backend && npm run dev
```

### Other scripts

```bash
npm run typecheck     # tsc --noEmit
npm run build         # Vinxi production build
npm start             # serve the built app
```

---

## Phase 2 smoke test (manual, browser)

1. Run backend: `cd ../backend && npm run dev` (port 3005, real Postgres in `.env`)
2. Run frontend: `cd ../frontend && npm run dev` (port 3000)
3. Open <http://localhost:3000>
4. You should be redirected to `/login` (since you're not authenticated)
5. There's no register flow in the UI yet — register a company via curl first:
   ```bash
   curl -X POST http://localhost:3005/auth/register/company \
     -H 'Content-Type: application/json' \
     -d '{"email":"admin@test.com","username":"acme","password":"pass1234","rePassword":"pass1234"}'
   ```
6. Click the "Компания" tab on `/login`
7. Log in with `admin@test.com` / `pass1234`
8. You should land on `/` — the throwaway home page that shows your username, role, company id, cashbox id
9. **Refresh the page** — the cookie persists, you stay logged in (the `TokenRenewer` re-hydrates from `/auth/protection`)
10. Click the "Изход" (logout) button — you go back to `/login` and the cookie is cleared
11. Try to visit `http://localhost:3000/` directly — you're redirected back to `/login`

---

## Layout

```
src/
  app.tsx                       — Router + QueryClient + TokenRenewer + global SCSS
  entry-client.tsx              — hydration entry
  entry-server.tsx              — SSR HTML shell (Inter + JetBrains Mono fonts)
  lib/
    queryClient.ts              — TanStack QueryClient
    api.ts                      — fetch wrapper (credentials, x-company-id, 401 retry, ApiError)
  stores/
    auth.ts                     — Solid createStore for auth state + selectors + normalizer
  features/
    auth/TokenRenewer.tsx       — mounted at root, polls /auth/protection every 14m
    api/auth.ts                 — TanStack mutations (login/logout/register)
  components/ui/
    CoreButton.tsx + .module.scss
    CoreInputField.tsx + .module.scss
    index.ts
  routes/
    login.tsx + login.module.scss
    (protected).tsx             — auth guard layout (renders Phase 2 placeholder)
    (protected)/
      index.tsx + index.module.scss   — throwaway home with logout button
  types/index.ts                — all domain models + payload types
  styles/
    _variables.scss             — design tokens (colors, spacing, type, shadows)
    _maps.scss                  — color/status/spacing maps + helper functions
    _mixins.scss                — flex / surface / button-variant / scrollbar mixins
    _base.scss                  — CSS reset + typography + utility classes
    global.scss                 — entry point for `app.tsx` import
```

---

## Phase 2 landmine status (the 5 cross-cutting risks called out in the master plan)

| Landmine | How it was resolved |
|---|---|
| **CORS + cookies** | Backend: `cors({ origin: <CORS_ORIGIN env>, credentials: true })` (see [backend/src/server.ts](../backend/src/server.ts)). Backend cookies: `httpOnly: true`, `secure: env.IS_PROD`, `sameSite: env.IS_PROD ? 'strict' : 'lax'` (see [backend/src/helpers/jwt.ts](../backend/src/helpers/jwt.ts)). Frontend: every fetch sends `credentials: 'include'` from `src/lib/api.ts`. |
| **SolidStart SSR vs cookie auth** | All data loads are **client-side** via TanStack Query. Server-side `fetch` would not forward browser cookies — and we never do server fetches that depend on auth. The `(protected).tsx` layout waits for client-side `isInitialized` before rendering, so SSR returns an empty placeholder until the client hydrates. No cookie forwarding logic required. |
| **Env wiring** | Frontend uses the Vinxi proxy: `/api/*` → `http://localhost:3005/*` in dev (see [app.config.ts](app.config.ts)). No `VITE_API_URL` env needed — production deployments configure the proxy/reverse proxy at the hosting layer. Backend's `CORS_ORIGIN` is the only origin variable; defaults to localhost:3000 (this dev server). |
| **CSRF posture** | Cookie is `SameSite=Strict` in production. Frontend and backend run on the same eTLD+1 in production (one origin via reverse proxy). The proxy in dev keeps requests same-site too. No CSRF tokens required. If you ever cross-site deploy, change `sameSite` to `'none'` (with `secure: true`) and add CSRF tokens. |
| **Error contract** | Backend always returns `{ data: T }` on success and `{ error: string }` on failure (see [backend/src/helpers/response.ts](../backend/src/helpers/response.ts)). Frontend's `ApiError` (in [src/lib/api.ts](src/lib/api.ts)) preserves `status` + `data` so components can `catch (err) { if (err instanceof ApiError) ... }`. Every Phase 1 endpoint conforms; every future endpoint will inherit this shape because it uses the same response helpers. |

---

## Verification checklist (matches the plan)

- [x] SolidStart project scaffolded
- [x] TypeScript strict mode, type-check clean (`npm run typecheck`)
- [x] Dev server boots: `npm run dev` → http://localhost:3000
- [x] Production build clean: `npm run build`
- [x] Login page renders all Bulgarian text: ACCOUNTER, Добре дошли, Техник, Компания
- [x] `/api/*` requests proxy to `:3005`
- [ ] **Live browser flow tested** (requires running backend with reachable DB — see smoke test above)
