# Build Status — Car Services Accountant Rewrite

> **Single source of truth.** Any AI picking up work should read this file first to know where things stand. Phases are designed to be handed off cleanly — a fresh AI can pick up any pending phase with only this file + the relevant plan files.

**Last updated:** All 4 phases complete · live browser smoke pass pending user

---

## Build path (4 phases)

```
✅ Phase 1 — Backend foundation + auth        (DONE — 38 tests)
✅ Phase 2 — Frontend foundation + auth + smoke (DONE)
✅ Phase 3 — Remaining backend endpoints      (DONE — 117 tests total, 19 endpoints)
✅ Phase 4 — Remaining frontend pages         (DONE — all 10 routes serve 200)
```

See [plans/let-s-make-a-good-quirky-mochi.md](../../Users/georg/.claude/plans/let-s-make-a-good-quirky-mochi.md) for the strategic plan and rationale (why backend-first with an integration pause).

---

## Project layout

```
D:\CarServicesAccountant\
├── old/                  ← original working app (reference only, do not modify)
│   ├── Backend/          ← Express + raw pg
│   └── Frontend/         ← React 19 + Redux + SCSS Modules
├── backend/              ← NEW backend (Phase 1 built; Phase 3 will extend)
├── frontend/             ← NEW frontend (Phase 2 will create; Phase 4 will extend)
├── plans/
│   ├── backend-rewrite/  ← 27 prompt files (Phase 1 used 8, Phase 3 will use 19)
│   └── frontend-rewrite/ ← 21 prompt files (Phase 2 uses ~9, Phase 4 uses ~12)
└── BUILD_STATUS.md       ← this file
```

---

## ✅ Phase 1 — Backend foundation + auth (COMPLETE)

**Built at:** `D:\CarServicesAccountant\backend\`
**Plan prompts consumed:** [00-foundation.md](plans/backend-rewrite/00-foundation.md) through [07-auth-protection.md](plans/backend-rewrite/07-auth-protection.md)
**Verification:** 29 jest tests pass (`npm test`), `tsc -p tsconfig.build.json` clean

### Files built

| Path | Purpose |
|---|---|
| `backend/package.json` | deps: express, pg, bcrypt, jsonwebtoken, cookie-parser, cors, dotenv, zod, pino, pino-http |
| `backend/tsconfig.json` | strict TS (includes tests for ts-jest) |
| `backend/tsconfig.build.json` | excludes `__tests__` from prod build |
| `backend/jest.config.ts` + `jest.setup.ts` | jest with env stubs |
| `backend/.env.example` | PORT, DATABASE_URL, JWT_SECRET, CORS_ORIGIN, NODE_ENV |
| `backend/.gitignore` | node_modules, dist, .env |
| `backend/README.md` | setup + curl smoke-test instructions |
| `backend/src/config/env.ts` | env validation — fail fast on startup |
| `backend/src/db.ts` | pg Pool + `setCompanyContext()` + `healthCheck()` |
| `backend/src/logger.ts` | pino (silent in tests, pretty in dev) |
| `backend/src/helpers/response.ts` | ok / created / noContent / badRequest / unauthorized / forbidden / notFound / conflict / serverError |
| `backend/src/helpers/jwt.ts` | `signAuthToken` / `setAuthCookie` / `clearAuthCookie` |
| `backend/src/types/models.ts` | Company, Employer, Car, Repair, Part, CashBox, AuthUserPayload |
| `backend/src/types/express.d.ts` | augments Request with `user`, `companyId` |
| `backend/src/middleware/auth.ts` | `extractUser` — permissive JWT extractor (cookie or x-authorization) |
| `backend/src/middleware/requireAuth.ts` | 401 guard |
| `backend/src/middleware/requireCompany.ts` | x-company-id validator → sets `req.companyId` |
| `backend/src/validators/auth.ts` | Zod schemas: registerCompany, registerEmployee, login |
| `backend/src/services/authService.ts` | DB queries + bcrypt + atomic company+cashbox creation |
| `backend/src/controllers/authController.ts` | registerCompany, registerEmployee, loginEmployee, loginCompany, logout, protection |
| `backend/src/routes/auth.ts` | mounts all six auth endpoints |
| `backend/src/server.ts` | express app, global error handler, DB health check on boot |
| `backend/src/__tests__/server.test.ts` | foundation tests |
| `backend/src/__tests__/middleware.test.ts` | middleware tests (10 cases) |
| `backend/src/__tests__/auth.test.ts` | auth tests (15 cases, DB mocked) |

### Endpoints live

| Method | Path | Body / response shape | Notes |
|---|---|---|---|
| POST | `/auth/register/company` | → 201 `{ data: { id, username, email, role, token } }` + cookie | atomic company + cashbox |
| POST | `/auth/register` | → 201 employer + token | validates `companyID` exists |
| POST | `/auth/login` | → 200 `{ data: { employer, company, token } }` | |
| POST | `/auth/login/company` | → 200 `{ data: { company, cashBoxId, employers, token } }` | |
| POST | `/auth/logout` | → 200, clears cookie | |
| GET | `/auth/protection` | → 200 fresh user + token (requires auth) | rejects deleted accounts |

### How to verify locally

```bash
cd backend
npm install
cp .env.example .env       # fill in DATABASE_URL etc.
npm test                   # 29 tests should pass
npm run build              # clean TS compile
npm run dev                # starts on :3005 (needs real DB)
```

Manual curl smoke test sequence is in [backend/README.md](backend/README.md#phase-1-smoke-test-manual-with-curl).

---

## ✅ Phase 2 — Frontend foundation + auth + integration smoke test (COMPLETE)

**To be built at:** `D:\CarServicesAccountant\frontend\` (does not exist yet)
**Plan prompts to consume:** From [plans/frontend-rewrite/](plans/frontend-rewrite/):
1. [00-foundation.md](plans/frontend-rewrite/00-foundation.md) — SolidStart + SASS + TanStack Query setup
2. [01-types.md](plans/frontend-rewrite/01-types.md) — TypeScript interfaces
3. [02-auth-store.md](plans/frontend-rewrite/02-auth-store.md) — Solid `createStore` auth state
4. [03-api-client.md](plans/frontend-rewrite/03-api-client.md) — fetch wrapper with 401 retry
5. [04-routing.md](plans/frontend-rewrite/04-routing.md) — file-based routing + `(protected)` layout + `TokenRenewer`
6. [05-api-auth.md](plans/frontend-rewrite/05-api-auth.md) — TanStack mutations for auth
7. [09-ui-button.md](plans/frontend-rewrite/09-ui-button.md) — CoreButton only
8. [10-ui-input-text-select.md](plans/frontend-rewrite/10-ui-input-text-select.md) — CoreInputField only (skip CoreText, SelectField for now)
9. [12-page-login.md](plans/frontend-rewrite/12-page-login.md) — login page
10. **NEW (not in plan):** a throwaway `/` placeholder page showing `Hello, {auth.user.username}` and a logout button

**Backend must be running** during Phase 2 work (`cd backend && npm run dev`) so the frontend can hit `/api/auth/*`.

### Exit criteria

1. Browser flow works: visit `/login`, register → redirect to home → see username → click logout → back to `/login`
2. Cookie persists across page refresh
3. The 5 cross-cutting landmines (CORS, SSR vs cookies, env wiring, CSRF posture, error contract) are resolved — see [master plan](../../Users/georg/.claude/plans/let-s-make-a-good-quirky-mochi.md#sequencing-landmines-resolve-in-phase-2--not-phase-3) for details
4. (Stretch) deploy this minimal version somewhere real to validate prod cookie config

### Prompt for the next AI

> Read `BUILD_STATUS.md`, then implement Phase 2 (frontend foundation + auth + integration smoke). Backend is fully built at `D:\CarServicesAccountant\backend\` and runnable via `npm run dev`. The frontend folder `D:\CarServicesAccountant\frontend\` does not yet exist. Follow the 10 numbered tasks in the Phase 2 section. Verify by running the backend + frontend together in a browser and exercising the register → home → logout flow. Update `BUILD_STATUS.md` and the Phase 2 checklist below as you complete items.

### Phase 2 checklist

- [x] 2.1 SolidStart project scaffolded at `frontend/`
- [x] 2.2 Shared TypeScript types
- [x] 2.3 Auth store (`stores/auth.ts`)
- [x] 2.4 API client with 401 retry (`lib/api.ts`)
- [x] 2.5 Router + `(protected)` layout + TokenRenewer
- [x] 2.6 Auth API hooks (login/register/logout)
- [x] 2.7 CoreButton + CoreInputField components
- [x] 2.8 Login page renders correctly
- [x] 2.9 Throwaway home page with logout button
- [x] 2.10 Dev server boots + production build clean + login HTML renders (✋ live browser flow against real DB pending user — see `frontend/README.md`)
- [x] 2.11 Landmines documented as resolved (CORS, SSR/cookie, env, CSRF, errors) — see [frontend/README.md](frontend/README.md#phase-2-landmine-status)

### Files built in Phase 2

```
frontend/
  package.json, tsconfig.json, app.config.ts, .gitignore, README.md
  src/
    app.tsx, entry-client.tsx, entry-server.tsx
    lib/queryClient.ts, lib/api.ts
    stores/auth.ts
    features/auth/TokenRenewer.tsx
    features/api/auth.ts
    components/ui/CoreButton.tsx (+ .module.scss)
    components/ui/CoreInputField.tsx (+ .module.scss)
    components/ui/index.ts
    routes/login.tsx (+ .module.scss)
    routes/(protected).tsx
    routes/(protected)/index.tsx (+ .module.scss)
    types/index.ts
    styles/_variables.scss, _maps.scss, _mixins.scss, _base.scss, global.scss
```

---

## ✅ Phase 3 — Remaining backend endpoints (COMPLETE)

**Builds on:** existing `backend/` (Phase 1 output)
**Plan prompts to consume:** From [plans/backend-rewrite/](plans/backend-rewrite/), prompts **08 through 26**:

| Domain | Prompts | Endpoints |
|---|---|---|
| Cars | 08–13 | POST/GET list/GET one/GET search/PATCH/DELETE |
| Repairs | 14–20 | POST/GET list/GET one/PATCH/POST finish/DELETE/POST batch |
| Employers | 21–24 | GET list/GET one/PATCH/DELETE |
| Cashbox | 25–26 | GET/PATCH |

Within each domain, order matters (create → list → one → update → delete). Across domains, any order works.

### Prompt for the next AI

> Read `BUILD_STATUS.md`. Phase 1 (backend auth) is complete in `D:\CarServicesAccountant\backend\`. Build the remaining endpoints from `plans/backend-rewrite/` prompts 08–26. Each prompt is self-contained. Follow the same patterns established in Phase 1: Zod validators in `src/validators/`, services in `src/services/`, controllers in `src/controllers/`, mount in `src/server.ts`. Write tests in `src/__tests__/` using the DB-mock pattern from `auth.test.ts`. All endpoints must use `requireAuth` + `requireCompany` middleware. Run `npm test` and `npm run build` after each domain. Update the Phase 3 checklist below.

### Phase 3 checklist

- [x] 3.1 Cars (prompts 08–13) — 6 endpoints + 24 tests
- [x] 3.2 Repairs (prompts 14–20) — 7 endpoints + 29 tests
- [x] 3.3 Employers (prompts 21–24) — 4 endpoints + 16 tests
- [x] 3.4 Cashbox (prompts 25–26) — 2 endpoints + 13 tests
- [x] 3.5 All 117 tests passing, `tsc -p tsconfig.build.json` clean

### Files added in Phase 3

```
backend/src/
  validators/
    car.ts, repair.ts, repairs.ts, employer.ts, cashbox.ts
  services/
    carService.ts, repairService.ts, employerService.ts, cashboxService.ts
  controllers/
    carController.ts, repairController.ts, repairsController.ts,
    employerController.ts, cashboxController.ts
  routes/
    car.ts, repair.ts, repairs.ts, employers.ts, cashbox.ts
  __tests__/
    car.test.ts, repair.test.ts, employers.test.ts, cashbox.test.ts
```

### Endpoints live (all)

| Method | Path | Status |
|---|---|---|
| POST   | `/car`                          | ✅ |
| GET    | `/car?page&limit`               | ✅ paginated |
| GET    | `/car/:carID`                   | ✅ |
| GET    | `/car/search/:mark/:model`      | ✅ case-insensitive |
| PATCH  | `/car/:carID`                   | ✅ partial |
| DELETE | `/car/:carID`                   | ✅ 204 |
| POST   | `/repair/:carID`                | ✅ transactional + parts |
| GET    | `/repair?page&limit`            | ✅ paginated |
| GET    | `/repair/:repairID`             | ✅ with parts |
| PATCH  | `/repair/:repairID`             | ✅ parts replacement atomic |
| POST   | `/repair/finished/:repairID`    | ✅ marks done |
| DELETE | `/repair/:repairID`             | ✅ |
| POST   | `/repairs/updates`              | ✅ batch, transactional |
| GET    | `/employers?page&limit`         | ✅ no passwords |
| GET    | `/employers/:empId`             | ✅ no password |
| PATCH  | `/employers/:employerID`        | ✅ profile + password change |
| DELETE | `/employers/:employerID`        | ✅ |
| GET    | `/cashbox/:id`                  | ✅ |
| PATCH  | `/cashbox/:id`                  | ✅ partial |

---

## ✅ Phase 4 — Remaining frontend pages (COMPLETE)

**Builds on:** existing `frontend/` (Phase 2 output)
**Plan prompts to consume:** From [plans/frontend-rewrite/](plans/frontend-rewrite/):

1. [06-api-car.md](plans/frontend-rewrite/06-api-car.md), [07-api-repair.md](plans/frontend-rewrite/07-api-repair.md), [08-api-cashbox-employer.md](plans/frontend-rewrite/08-api-cashbox-employer.md) — TanStack Query hooks
2. Finish UI primitives skipped in Phase 2: CoreText + SelectField (from [10-ui-input-text-select.md](plans/frontend-rewrite/10-ui-input-text-select.md))
3. [11-layout.md](plans/frontend-rewrite/11-layout.md) — MainLayout + Sidebar + Header
4. Pages, in this strict order (deps flow top-down):
   - [13-page-home.md](plans/frontend-rewrite/13-page-home.md) — replaces the Phase 2 throwaway home
   - [15-page-add-car.md](plans/frontend-rewrite/15-page-add-car.md)
   - [16-page-repairs.md](plans/frontend-rewrite/16-page-repairs.md)
   - [18-page-employees.md](plans/frontend-rewrite/18-page-employees.md)
   - [17-page-payments-reports.md](plans/frontend-rewrite/17-page-payments-reports.md)
   - [14-page-dashboard.md](plans/frontend-rewrite/14-page-dashboard.md) — last (aggregates everything)

### Prompt for the next AI

> Read `BUILD_STATUS.md`. Phase 2 (frontend foundation + login) is complete. Build remaining API hooks, UI primitives, layout, and pages per the Phase 4 list. Backend is fully built; both run concurrently. Match the visual design from `old/Frontend/` exactly — every color, spacing, mixin is preserved verbatim in the SCSS partials (`frontend/src/styles/`). Replace the Phase 2 throwaway home with the real Home page (prompt 13). Update the Phase 4 checklist below.

### Phase 4 checklist

- [x] 4.1 Car / Repair / Cashbox / Employer API hooks
- [x] 4.2 CoreText + SelectField primitives
- [x] 4.3 MainLayout + Sidebar + Header (wired into `(protected)` layout)
- [x] 4.4 Home (replaces throwaway) — car grid + pagination
- [x] 4.5 Add Car — cascading mark→model selects from `carModels.json`
- [x] 4.6 Repairs list + Add Repair (dynamic services & parts rows via `createStore`)
- [x] 4.7 Employees + Add Employee (with password mismatch inline error)
- [x] 4.8 Payments + Reports
- [x] 4.9 Dashboard (stat cards + activity feed + quick links)
- [x] 4.10 All 10 frontend routes serve 200 in dev. **Live DB exercise pending user** — see `frontend/README.md`.

### Files added in Phase 4

```
frontend/src/
  features/api/
    car.ts, repair.ts, cashbox.ts, employer.ts
  components/ui/
    CoreText.tsx + .module.scss
    SelectField.tsx + .module.scss
  layouts/
    MainLayout.tsx + .module.scss
    Sidebar.tsx + .module.scss
    Header.tsx + .module.scss
  routes/(protected)/
    index.tsx + index.module.scss              (Home — car grid; replaced throwaway)
    dashboard.tsx + dashboard.module.scss
    cars/add.tsx + cars/add.module.scss
    repairs/index.tsx + .module.scss
    repairs/add.tsx + .module.scss
    employees/index.tsx + .module.scss
    employees/add.tsx + .module.scss
    payments.tsx + payments.module.scss
    reports.tsx + reports.module.scss
  data/
    carModels.json                              (copied from old frontend)
```

### Routes live

| URL | Page | Source file |
|---|---|---|
| `/login` | Login (split hero/form, mode toggle) | `src/routes/login.tsx` |
| `/` | Home — car grid | `(protected)/index.tsx` |
| `/dashboard` | Dashboard — KPI cards + activity + quick links | `(protected)/dashboard.tsx` |
| `/cars/add` | Add Car — cascading mark→model | `(protected)/cars/add.tsx` |
| `/repairs` | Repairs list | `(protected)/repairs/index.tsx` |
| `/repairs/add` | Add Repair — dynamic services + parts | `(protected)/repairs/add.tsx` |
| `/payments` | Payments tracker | `(protected)/payments.tsx` |
| `/reports` | Reports — KPI + monthly bar chart | `(protected)/reports.tsx` |
| `/employees` | Employees grid | `(protected)/employees/index.tsx` |
| `/employees/add` | Add Employee | `(protected)/employees/add.tsx` |

---

## Reference: how to hand off a phase

When you finish a phase:

1. Move the phase's status emoji from `⏳` → `✅` in the top "Build path" section
2. Move the next phase from `⏸` → `⏳`
3. Update **Last updated** at the top
4. Tick all checklist boxes in the completed phase's section
5. If you added files outside the plan, list them in that phase's "Files built" table

Each phase section is self-contained — the "Prompt for the next AI" line is the exact brief to paste into a new chat.
