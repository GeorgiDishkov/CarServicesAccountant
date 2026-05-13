# Frontend Rewrite — Prompt Files Index

> **New stack:** SolidJS + SolidStart + TanStack Solid Query + **SASS + CSS Modules** + Lucide-Solid.
> **Visual design preserved 100%** — every SCSS file, variable, mixin, and component style from the old codebase is documented exactly. Only the framework changes.
>
> **Progress:** Not started yet. Frontend will be built at `D:\CarServicesAccountant\frontend\` in **Phase 2** (foundation + auth) and **Phase 4** (remaining pages). See [../../BUILD_STATUS.md](../../BUILD_STATUS.md).

---

## How to Use

1. Open `_context.md` — copy the full contents (design tokens + stack)
2. Open the prompt file for the component/page you want to build
3. Paste both into your AI of choice
4. Review, then check the boxes in the prompt file

> **SCSS auto-injection:** `app.config.ts` configures Vite's `additionalData` to inject `_variables`, `_maps`, and `_mixins` into every `.module.scss`. Component SCSS files use `$color-bg-card`, `@include card-style`, etc. directly — no manual `@use`.

---

## File Index

| # | File | What it builds | Status |
|---|------|----------------|--------|
| `_context.md` | [_context.md](./_context.md) | Shared context — stack, design tokens, conventions | — |
| 00 | [00-foundation.md](./00-foundation.md) | SolidStart bootstrap, Vinxi+SCSS config, all `src/styles/` files | - [ ] Done |
| 01 | [01-types.md](./01-types.md) | All TypeScript interfaces | - [ ] Done |
| 02 | [02-auth-store.md](./02-auth-store.md) | Solid `createStore`-based auth state (replaces Redux) | - [ ] Done |
| 03 | [03-api-client.md](./03-api-client.md) | `fetch` wrapper with credentials, x-company-id, 401 retry | - [ ] Done |
| 04 | [04-routing.md](./04-routing.md) | SolidStart file-based routing, `(protected)` layout, `TokenRenewer` | - [ ] Done |
| 05 | [05-api-auth.md](./05-api-auth.md) | Auth mutations with TanStack Solid Query | - [ ] Done |
| 06 | [06-api-car.md](./06-api-car.md) | Car queries + mutations | - [ ] Done |
| 07 | [07-api-repair.md](./07-api-repair.md) | Repair queries + mutations | - [ ] Done |
| 08 | [08-api-cashbox-employer.md](./08-api-cashbox-employer.md) | Cashbox + Employer queries/mutations | - [ ] Done |
| 09 | [09-ui-button.md](./09-ui-button.md) | `CoreButton` — TSX + `.module.scss` | - [ ] Done |
| 10 | [10-ui-input-text-select.md](./10-ui-input-text-select.md) | `CoreInputField` + `CoreText` + `SelectField` | - [ ] Done |
| 11 | [11-layout.md](./11-layout.md) | `MainLayout` + `Sidebar` (glow, active states) + `Header` (breadcrumbs) | - [ ] Done |
| 12 | [12-page-login.md](./12-page-login.md) | Login — split hero/form, mode toggle (Техник / Компания) | - [ ] Done |
| 13 | [13-page-home.md](./13-page-home.md) | Home — car grid with pagination | - [ ] Done |
| 14 | [14-page-dashboard.md](./14-page-dashboard.md) | Dashboard — 4 KPI cards + activity feed + quick links | - [ ] Done |
| 15 | [15-page-add-car.md](./15-page-add-car.md) | Add Car — cascading mark→model selects | - [ ] Done |
| 16 | [16-page-repairs.md](./16-page-repairs.md) | Repairs list + Add Repair (dynamic services & parts) | - [ ] Done |
| 17 | [17-page-payments-reports.md](./17-page-payments-reports.md) | Payments tracker + Reports bar chart | - [ ] Done |
| 18 | [18-page-employees.md](./18-page-employees.md) | Employees grid + Add Employee form | - [ ] Done |

---

## Build Order

```
00 Foundation (SolidStart + SASS + tokens)
└── 01 Types
    └── 02 Auth Store (createStore)
        └── 03 API Client (fetch wrapper)
            └── 04 Routing + TokenRenewer + (protected) layout
                ├── 05 Auth API mutations
                ├── 06 Car API
                ├── 07 Repair API
                └── 08 Cashbox + Employer API
                    └── 09 CoreButton
                        └── 10 CoreInputField + CoreText + SelectField
                            └── 11 MainLayout + Sidebar + Header
                                ├── 12 Login Page
                                ├── 13 Home Page
                                ├── 14 Dashboard
                                ├── 15 Add Car
                                ├── 16 Repairs + Add Repair
                                ├── 17 Payments + Reports
                                └── 18 Employees + Add Employee
```

---

## Stack Comparison Snapshot

| Area | Old (React) | New (Solid) |
|------|-------------|-------------|
| Framework | React 19 | **SolidJS + SolidStart** |
| State (client) | Redux Toolkit | **Solid `createStore`** |
| State (server) | RTK Query | **TanStack Solid Query** |
| Routing | React Router 7 | **Solid Router** (file-based, built-in) |
| Styling | SCSS Modules | **SCSS Modules** (unchanged ✓) |
| Icons | `lucide-react` | **`lucide-solid`** |
| HTTP | `fetchBaseQuery` (RTK) | **`fetch` wrapper (~60 lines)** |
| Effects | `useEffect` | `createEffect` |
| Local state | `useState` | `createSignal` |
| Lists | `arr.map()` | `<For each={arr}>` |
| Conditional | `cond && <X/>` | `<Show when={cond}>` |
| className | `className={styles.x}` | **`class={styles.x}`** |
| Input change | `onChange` | **`onInput`** |

---

## Design Token Quick Reference

| Token | Value |
|-------|-------|
| Background primary | `#0b1220` |
| Background card | `#111c33` |
| Accent | `#00d1ff` |
| Text primary | `#e6edf3` |
| Text muted | `#64748b` |
| Success | `#22c55e` |
| Warning | `#f5b942` |
| Error | `#ff4d4f` |
| Border subtle | `rgba(255,255,255,0.06)` |
| Border accent | `rgba(0,209,255,0.35)` |
| Radius md | `10px` |
| Radius lg | `16px` |
| Sidebar width | `240px` |
| Header height | `60px` |
| Font sans | Inter |
| Font mono | JetBrains Mono |
