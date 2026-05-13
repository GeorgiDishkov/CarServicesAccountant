# Shared Frontend Context

> Paste this into every AI prompt. It contains the full design system, stack, and conventions for the new SolidJS-based frontend.

---

## Tech Stack

- **Framework:** SolidJS + SolidStart (SSR-ready, file-based routing)
- **Build:** Vinxi (SolidStart's bundler, Vite-based)
- **State:**
  - Local: `createSignal`, `createStore`
  - Server: TanStack Query (`@tanstack/solid-query`) — handles caching, refetch, invalidation
  - Auth: Solid store at `src/stores/auth.ts` (no Redux)
- **Routing:** Solid Router (built into SolidStart) — file-based, `src/routes/*.tsx`
- **Styling:** **SASS + CSS Modules** (`.module.scss` per component). Variables, maps, and mixins auto-injected via Vite — never `@use` them manually in module files.
- **Icons:** `lucide-solid`
- **Fonts:** Inter (sans), JetBrains Mono (mono) — loaded via Google Fonts in `app.html`
- **Language:** TypeScript strict mode

---

## Critical SolidJS Differences from React

| React | SolidJS |
|---|---|
| `useState` | `createSignal` — returns `[getter, setter]`, getter must be called: `count()` |
| `useEffect` | `createEffect` |
| `useMemo` | `createMemo` |
| `useContext` | `useContext` (same) |
| `useRef` | plain variable with `ref={el => ...}` or `let el; <div ref={el}>` |
| `{cond && <X/>}` | `<Show when={cond}><X/></Show>` |
| `arr.map(...)` | `<For each={arr}>{(item) => ...}</For>` |
| `props.children` | `props.children` (same, but lazy) |
| Re-renders on state change | No re-renders — only the changed signal updates the DOM |
| `onClick={...}` | `onClick={...}` (same JSX) |
| `className` | **`class`** (HTML-native) |
| `className={styles.foo}` | **`class={styles.foo}`** |
| `htmlFor` | **`for`** |
| `onChange` (input) | **`onInput`** (fires on every keystroke) |
| Conditional classes | **`classList={{ [styles.active]: isActive() }}`** — Solid idiom |

**Props are NOT destructurable** — accessing `props.foo` keeps reactivity, `const { foo } = props` breaks it. Use `splitProps` or `mergeProps` from `solid-js`.

---

## TanStack Query (Solid version)

```ts
import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query'

// Query — options is a FUNCTION (reactive)
const cars = createQuery(() => ({
  queryKey: ['cars', page()],
  queryFn:  () => api.get(`/car?page=${page()}`),
}))

// Access: cars.data, cars.isLoading, cars.isError, cars.error

// Mutation
const createCar = createMutation(() => ({
  mutationFn: (body: CreateCarPayload) => api.post('/car', body),
  onSuccess: () => qc.invalidateQueries({ queryKey: ['cars'] }),
}))

// Trigger: createCar.mutate(payload) or await createCar.mutateAsync(payload)
```

---

## Folder Structure

```
src/
  app.tsx                     # Root component (wraps Router + providers)
  entry-client.tsx            # Hydration entry
  entry-server.tsx            # SSR entry
  routes/                     # File-based routing
    login.tsx                 # /login
    style-guide.tsx           # /style-guide
    (protected).tsx           # layout route — wraps all protected pages
    (protected)/
      index.tsx               # /
      dashboard.tsx           # /dashboard
      cars/add.tsx            # /cars/add
      repairs/index.tsx       # /repairs
      repairs/add.tsx         # /repairs/add
      payments.tsx            # /payments
      reports.tsx             # /reports
      employees/index.tsx     # /employees
      employees/add.tsx       # /employees/add
  stores/
    auth.ts                   # createStore-based auth state
  lib/
    api.ts                    # fetch wrapper
  features/
    auth/
      TokenRenewer.tsx
    api/
      auth.ts
      car.ts
      repair.ts
      cashbox.ts
      employer.ts
  components/
    ui/
      CoreButton.tsx
      CoreButton.module.scss
      CoreInputField.tsx
      CoreInputField.module.scss
      CoreText.tsx
      CoreText.module.scss
      SelectField.tsx
      SelectField.module.scss
      index.ts
  layouts/
    MainLayout.tsx
    MainLayout.module.scss
    Sidebar.tsx
    Sidebar.module.scss
    Header.tsx
    Header.module.scss
  styles/
    _variables.scss           # design tokens
    _maps.scss                # color/status/spacing maps
    _mixins.scss              # reusable mixins
    _base.scss                # CSS reset + typography
    global.scss               # global entry — imports all + global utilities
    components/
      _buttons.scss            (optional shared classes)
      _badges.scss
      _inputs.scss
      _cards.scss
      _tables.scss
  types/
    index.ts
  data/
    carModels.json
  assets/
    hero.png
```

---

## COMPLETE DESIGN SYSTEM

Drop these into `src/styles/`. Every value is preserved verbatim from the original frontend.

### `_variables.scss`

```scss
// Backgrounds
$color-bg-primary:   #0b1220;
$color-bg-secondary: #0f1a2e;
$color-bg-card:      #111c33;
$color-bg-hover:     #16233b;
$color-bg-overlay:   rgba(11, 18, 32, 0.7);

// Text
$color-text-primary:   #e6edf3;
$color-text-secondary: #94a3b8;
$color-text-muted:     #64748b;
$color-text-inverted:  #0b1220;

// Accent
$color-accent-primary:   #00d1ff;
$color-accent-secondary: #38bdf8;

// Status
$color-success: #22c55e;
$color-warning: #f5b942;
$color-error:   #ff4d4f;
$color-neutral: #64748b;

// Borders
$color-border-subtle: rgba(255, 255, 255, 0.06);
$color-border-base:   rgba(255, 255, 255, 0.10);
$color-border-accent: rgba(0, 209, 255, 0.35);

// Typography
$font-sans: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
$font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", monospace;

$font-size-xs:   11px;
$font-size-sm:   13px;
$font-size-base: 14px;
$font-size-md:   15px;
$font-size-lg:   18px;
$font-size-xl:   22px;
$font-size-2xl:  28px;
$font-size-3xl:  36px;

$font-weight-regular:  400;
$font-weight-medium:   500;
$font-weight-semibold: 600;
$font-weight-bold:     700;

$line-height-tight:   1.2;
$line-height-base:    1.5;
$line-height-relaxed: 1.7;

$letter-spacing-tight: -0.02em;
$letter-spacing-base:   0;
$letter-spacing-wide:   0.04em;
$letter-spacing-wider:  0.08em;

// Spacing
$space-xs:  4px;
$space-sm:  8px;
$space-md:  16px;
$space-lg:  24px;
$space-xl:  32px;
$space-2xl: 48px;
$space-3xl: 64px;

// Border radius
$radius-sm:   6px;
$radius-md:   10px;
$radius-lg:   16px;
$radius-xl:   24px;
$radius-full: 9999px;

// Shadows
$shadow-soft:        0 4px 24px rgba(0, 0, 0, 0.45);
$shadow-card:        0 2px 12px rgba(0, 0, 0, 0.35), 0 1px 3px rgba(0, 0, 0, 0.25);
$shadow-glow:        0 0 12px rgba(0, 209, 255, 0.4);
$shadow-glow-strong: 0 0 24px rgba(0, 209, 255, 0.55);
$shadow-inset:       inset 0 1px 0 rgba(255, 255, 255, 0.04);

// Transitions
$transition-fast: all 0.15s ease;
$transition-base: all 0.22s ease;
$transition-slow: all 0.35s ease;

// Layout
$sidebar-width:           240px;
$sidebar-width-collapsed: 64px;
$panel-width:             340px;
$header-height:           60px;
$content-max-width:       1400px;

// Z-index
$z-base:     0;
$z-raised:   10;
$z-dropdown: 100;
$z-sticky:   200;
$z-overlay:  300;
$z-modal:    400;
$z-toast:    500;
```

### Key Mixins (auto-available in every `.module.scss`)

```scss
// Layout
@mixin flex-center, flex-between, flex-start, flex-col, flex-col-center

// Surfaces
@mixin card-style       // bg-card + border-subtle + radius-lg + shadow-card + shadow-inset
@mixin glass-effect     // rgba(17,28,51,0.65) + backdrop-filter blur(16px)
@mixin surface-raised   // bg-secondary + border-base + radius-md + shadow-soft

// Interaction
@mixin hover-effect, hover-glow, focus-ring

// Typography
@mixin text-truncate, text-label, mono

// Utilities
@mixin custom-scrollbar
@mixin status-badge($type)       // success | warning | error | neutral
@mixin button-variant($type)     // primary | secondary | ghost | danger
@mixin divider($direction)
@mixin respond-to($bp)           // sm 640 | md 768 | lg 1024 | xl 1280 | 2xl 1536
```

Full mixin source is in `00-foundation.md`.

### Status colors map (in `_maps.scss`)

```
success: bg rgba(34,197,94,0.12)  border rgba(34,197,94,0.40)  text #22C55E
warning: bg rgba(245,185,66,0.12) border rgba(245,185,66,0.40) text #F5B942
error:   bg rgba(255,77,79,0.12)  border rgba(255,77,79,0.40)  text #FF4D4F
neutral: bg rgba(100,116,139,0.12) border rgba(100,116,139,0.35) text #94A3B8
```

---

## Vinxi/Vite Config — auto-inject SCSS tokens

```ts
// app.config.ts
import { defineConfig } from '@solidjs/start/config'

export default defineConfig({
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `
            @use '@/styles/variables' as *;
            @use '@/styles/maps'      as *;
            @use '@/styles/mixins'    as *;
          `,
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3005',
          rewrite: (p) => p.replace(/^\/api/, ''),
          changeOrigin: true,
        },
      },
    },
  },
})
```

**This means** every `.module.scss` file has all variables, maps, and mixins available without `@use` — just reference `$color-bg-card`, `@include card-style`, etc.

---

## SCSS Modules with SolidJS — syntax

```tsx
import styles from './CoreButton.module.scss'

// Static class
<button class={styles.btn}>Click</button>

// Conditional class — Solid idiom
<button classList={{
  [styles.btn]: true,
  [styles.btnActive]: isActive(),
}}>Click</button>

// Multiple classes — template string or array join
<button class={`${styles.btn} ${styles['btn--primary']}`}>Click</button>

// Or with clsx (recommended for complex conditions)
import clsx from 'clsx'
<button class={clsx(styles.btn, isActive() && styles.active)}>Click</button>
```

> **Note:** Solid prefers `classList` for conditionals — it's reactive and only toggles the changed class without re-rendering the element.

---

## Routing Map (SolidStart file-based)

| URL | File | Protected |
|-----|------|-----------|
| `/login` | `src/routes/login.tsx` | No |
| `/style-guide` | `src/routes/style-guide.tsx` | No |
| `/` | `src/routes/(protected)/index.tsx` | Yes |
| `/dashboard` | `src/routes/(protected)/dashboard.tsx` | Yes |
| `/cars/add` | `src/routes/(protected)/cars/add.tsx` | Yes |
| `/repairs` | `src/routes/(protected)/repairs/index.tsx` | Yes |
| `/repairs/add` | `src/routes/(protected)/repairs/add.tsx` | Yes |
| `/payments` | `src/routes/(protected)/payments.tsx` | Yes |
| `/reports` | `src/routes/(protected)/reports.tsx` | Yes |
| `/employees` | `src/routes/(protected)/employees/index.tsx` | Yes |
| `/employees/add` | `src/routes/(protected)/employees/add.tsx` | Yes |

`(protected)` is a route group — its name doesn't appear in URLs, but the matching `(protected).tsx` layout file wraps all children in `MainLayout` + auth guard.

---

## Auth Store Shape

```ts
{
  user: AuthUser | null
  companyId: string | null
  isCompany: boolean
  cashBoxId: string | null
  isInitialized: boolean
}
```

API: `auth.user`, `setCredentials({...})`, `clearCredentials()`.

---

## API Conventions (unchanged from old)

- Base URL: `/api/` (Vinxi dev proxies to backend port 3005)
- `credentials: 'include'` on every request (httpOnly cookie)
- `x-company-id` header auto-injected from auth store
- 401 on any request (except `/auth/protection`) → retry once via `/auth/protection`, then clear auth
- TanStack Query keys:
  - `['cars']`, `['cars', id]`, `['cars', 'list', page]`
  - `['repairs']`, `['repairs', id]`
  - `['employers']`, `['employers', id]`
  - `['cashbox', id]`

---

## Coding Conventions

- All UI text in **Bulgarian** (Всички коли, Табло, Поправки, etc.)
- SCSS Modules per component — never inline styles, never global classes inside components
- Lucide icons from `lucide-solid`
- TanStack Query for ALL server state — no manual `fetch` in components
- Component files: `.tsx`, default named exports for pages, named exports for components
- Signals access: always call as function — `count()` not `count`
- File pairs: `Component.tsx` + `Component.module.scss` in the same folder
