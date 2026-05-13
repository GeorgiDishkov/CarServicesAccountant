# Prompt: Foundation Setup (SolidStart + SCSS Modules)

> **Status**
> - [x] Implemented
> - [x] Builds without errors (`npm run build`)

---

## Context

See [_context.md](./_context.md) for full stack, design system, and conventions.

---

## Task

Bootstrap a new SolidStart project with SASS, TanStack Solid Query, and Lucide-Solid. Set up all global style files. No components or pages yet — only scaffolding.

---

## Implementation Steps

- [x] **1.** Scaffold a new SolidStart project at `D:\CarServicesAccountant\frontend\` (`npm create solid@latest`, choose TypeScript)
- [x] **2.** Install runtime deps: `@solidjs/start`, `@solidjs/router`, `@solidjs/meta`, `solid-js`, `@tanstack/solid-query`, `lucide-solid`, `clsx`
- [x] **3.** Install dev deps: `typescript`, `vinxi`, `sass`
- [x] **4.** Add npm scripts (`dev`, `build`, `start`)
- [x] **5.** Create `app.config.ts` with the Vite proxy (`/api` → `http://localhost:3005`) and SCSS `additionalData` block
- [x] **6.** Create `tsconfig.json` (strict mode, `jsxImportSource: solid-js`, `@/*` path alias)
- [x] **7.** Create `app.html` with Bulgarian lang attribute and Inter + JetBrains Mono `<link>` tags
- [x] **8.** Copy `_variables.scss` verbatim from `_context.md`
- [x] **9.** Create `_maps.scss` (color/status/spacing maps + helper functions)
- [x] **10.** Create `_mixins.scss` (flex helpers, surfaces, interaction, typography, scrollbar, status-badge, button-variant, divider, respond-to)
- [x] **11.** Create `_base.scss` (CSS reset + typography + utility classes + layout primitives)
- [x] **12.** Create `global.scss` entry that `@use`s all partials + adds global classes (`.toast`, `.spinner`, `.tooltip`, `.dropdown`, `.empty-state`)
- [x] **13.** Create `src/styles/components/` partials (`_buttons.scss`, `_inputs.scss`, `_cards.scss`, `_badges.scss`, `_tables.scss`) — copy from old frontend
- [x] **14.** Create `src/app.tsx` with `QueryClientProvider` + `TokenRenewer` + `Router` + `FileRoutes`
- [x] **15.** Create `src/entry-client.tsx` and `src/entry-server.tsx`
- [x] **16.** Create the empty `src/routes/` folder structure (placeholders OK)

---

## Verification

- [x] `npm install` completes with no errors
- [x] `npm run dev` boots Vinxi and serves on its default port (3000/5173) with no console errors
- [x] Visiting the root URL in a browser renders something (even just a blank Solid page) — no module-resolution failures (verified: `/login` returns 200 with rendered HTML)
- [x] `npm run build` completes successfully
- [ ] Dev tools show Inter font loading _(requires browser)_
- [x] A test `.module.scss` file can reference `$color-bg-primary` and `@include flex-center` without `@use` — confirming `additionalData` injection works (every component .module.scss does exactly this and builds)

---

## What to Build

### 1. Initialize SolidStart

```bash
npm create solid@latest
# Choose: SolidStart, with TypeScript
```

### 2. `package.json` dependencies

```json
{
  "dependencies": {
    "@solidjs/start":  "^1.x",
    "@solidjs/router": "^0.14.x",
    "@solidjs/meta":   "^0.29.x",
    "solid-js":        "^1.9.x",
    "@tanstack/solid-query": "^5.x",
    "lucide-solid":    "^0.x",
    "clsx":            "^2.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "vinxi":      "^0.4.x",
    "sass":       "^1.x"
  },
  "scripts": {
    "dev":   "vinxi dev",
    "build": "vinxi build",
    "start": "vinxi start"
  }
}
```

### 3. `app.config.ts`

```ts
import { defineConfig } from '@solidjs/start/config'
import path from 'node:path'

export default defineConfig({
  vite: {
    resolve: {
      alias: { '@': path.resolve(process.cwd(), './src') },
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
  },
})
```

This auto-injects design tokens into every `.module.scss` — no manual `@use` needed in component styles.

### 4. `tsconfig.json`

- `strict: true`, `target: ESNext`, `module: ESNext`
- `jsx: preserve`, `jsxImportSource: solid-js`
- `moduleResolution: bundler`
- `paths: { "@/*": ["./src/*"] }`

### 5. `app.html`

Inside `<head>`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
```

Set `<html lang="bg">`.

### 6. Style files in `src/styles/`

Create all of these. They are copied **verbatim** from the original frontend.

#### `_variables.scss`

(See full content in `_context.md` → DESIGN SYSTEM section.)

#### `_maps.scss`

```scss
@use 'sass:map';
@use 'variables' as *;

$colors: (
  'bg-primary':   $color-bg-primary,
  'bg-secondary': $color-bg-secondary,
  'bg-card':      $color-bg-card,
  'bg-hover':     $color-bg-hover,
  'text-primary':   $color-text-primary,
  'text-secondary': $color-text-secondary,
  'text-muted':     $color-text-muted,
  'text-inverted':  $color-text-inverted,
  'accent':         $color-accent-primary,
  'accent-soft':    $color-accent-secondary,
  'success':  $color-success,
  'warning':  $color-warning,
  'error':    $color-error,
  'neutral':  $color-neutral,
);

$status-colors: (
  'success': (
    'bg':     rgba(34, 197, 94, 0.12),
    'border': rgba(34, 197, 94, 0.40),
    'text':   #22C55E,
    'glow':   rgba(34, 197, 94, 0.25),
  ),
  'warning': (
    'bg':     rgba(245, 185, 66, 0.12),
    'border': rgba(245, 185, 66, 0.40),
    'text':   #F5B942,
    'glow':   rgba(245, 185, 66, 0.25),
  ),
  'error': (
    'bg':     rgba(255, 77, 79, 0.12),
    'border': rgba(255, 77, 79, 0.40),
    'text':   #FF4D4F,
    'glow':   rgba(255, 77, 79, 0.25),
  ),
  'neutral': (
    'bg':     rgba(100, 116, 139, 0.12),
    'border': rgba(100, 116, 139, 0.35),
    'text':   #94A3B8,
    'glow':   rgba(100, 116, 139, 0.20),
  ),
);

$spacings: (
  'xs': $space-xs, 'sm': $space-sm, 'md': $space-md,
  'lg': $space-lg, 'xl': $space-xl, '2xl': $space-2xl, '3xl': $space-3xl,
);

@function color($key)      { @return map.get($colors, $key); }
@function status($t, $v)   { @return map.get(map.get($status-colors, $t), $v); }
@function space($key)      { @return map.get($spacings, $key); }
```

#### `_mixins.scss`

```scss
@use 'sass:map';
@use 'variables' as *;
@use 'maps' as *;

// ── Layout ───────────────────────────────────
@mixin flex-center      { display: flex; align-items: center; justify-content: center; }
@mixin flex-between     { display: flex; align-items: center; justify-content: space-between; }
@mixin flex-start       { display: flex; align-items: center; justify-content: flex-start; }
@mixin flex-col         { display: flex; flex-direction: column; }
@mixin flex-col-center  { display: flex; flex-direction: column; align-items: center; justify-content: center; }

// ── Surfaces ─────────────────────────────────
@mixin card-style {
  background-color: $color-bg-card;
  border: 1px solid $color-border-subtle;
  border-radius: $radius-lg;
  box-shadow: $shadow-card, $shadow-inset;
}

@mixin glass-effect {
  background: rgba(17, 28, 51, 0.65);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  border: 1px solid rgba(255, 255, 255, 0.07);
}

@mixin surface-raised {
  background: $color-bg-secondary;
  border: 1px solid $color-border-base;
  border-radius: $radius-md;
  box-shadow: $shadow-soft;
}

// ── Interaction ──────────────────────────────
@mixin hover-effect {
  transition: $transition-base;
  &:hover { background-color: $color-bg-hover; transform: translateY(-2px); box-shadow: $shadow-card; }
}

@mixin hover-glow {
  transition: $transition-base;
  &:hover { box-shadow: $shadow-glow; border-color: $color-border-accent; }
}

@mixin focus-ring { outline: none; box-shadow: 0 0 0 2px rgba(0, 209, 255, 0.35); }

// ── Typography ───────────────────────────────
@mixin text-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@mixin text-label {
  font-size: $font-size-xs;
  font-weight: $font-weight-semibold;
  letter-spacing: $letter-spacing-wider;
  text-transform: uppercase;
  color: $color-text-muted;
}

@mixin mono {
  font-family: $font-mono;
  font-size: $font-size-sm;
  letter-spacing: $letter-spacing-tight;
}

// ── Scrollbar ────────────────────────────────
@mixin custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 209, 255, 0.20) transparent;

  &::-webkit-scrollbar       { width: 4px; height: 4px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 209, 255, 0.20);
    border-radius: $radius-full;
    &:hover { background: rgba(0, 209, 255, 0.40); }
  }
}

// ── Status badge ─────────────────────────────
@mixin status-badge($type) {
  $m: map.get($status-colors, $type);
  background-color: map.get($m, 'bg');
  border: 1px solid map.get($m, 'border');
  color: map.get($m, 'text');
}

// ── Button variants ──────────────────────────
@mixin button-variant($type) {
  @if $type == 'primary' {
    background: linear-gradient(135deg, rgba(0, 209, 255, 0.15), rgba(56, 189, 248, 0.10));
    border: 1px solid $color-border-accent;
    color: $color-accent-primary;
    box-shadow: $shadow-inset;
    &:hover:not(:disabled) {
      background: linear-gradient(135deg, rgba(0, 209, 255, 0.25), rgba(56, 189, 248, 0.18));
      box-shadow: $shadow-glow, $shadow-inset;
      border-color: $color-accent-primary;
      transform: translateY(-1px);
    }
    &:active:not(:disabled) { background: rgba(0, 209, 255, 0.10); box-shadow: none; transform: translateY(0); }
  }
  @if $type == 'secondary' {
    background: transparent; border: 1px solid $color-border-base; color: $color-text-secondary;
    &:hover:not(:disabled) { border-color: rgba(255, 255, 255, 0.20); color: $color-text-primary; background: $color-bg-hover; transform: translateY(-1px); }
    &:active:not(:disabled) { background: rgba(255, 255, 255, 0.03); transform: translateY(0); }
  }
  @if $type == 'ghost' {
    background: transparent; border: 1px solid transparent; color: $color-text-secondary;
    &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.05); color: $color-text-primary; border-color: $color-border-subtle; }
    &:active:not(:disabled) { background: rgba(255, 255, 255, 0.03); }
  }
  @if $type == 'danger' {
    background: rgba(255, 77, 79, 0.12); border: 1px solid rgba(255, 77, 79, 0.35); color: #FF4D4F;
    &:hover:not(:disabled) { background: rgba(255, 77, 79, 0.20); box-shadow: 0 0 12px rgba(255, 77, 79, 0.30); transform: translateY(-1px); }
    &:active:not(:disabled) { background: rgba(255, 77, 79, 0.10); transform: translateY(0); }
  }
}

@mixin divider($direction: horizontal) {
  @if $direction == horizontal { border: none; border-top:  1px solid $color-border-subtle; }
  @else                        { border: none; border-left: 1px solid $color-border-subtle; }
}

$breakpoints: ('sm':640px, 'md':768px, 'lg':1024px, 'xl':1280px, '2xl':1536px);

@mixin respond-to($bp) {
  $v: map.get($breakpoints, $bp);
  @media (max-width: $v) { @content; }
}
```

#### `_base.scss`

CSS reset + body styles + typography scale + global utility classes (`.text-primary`, `.text-muted`, `.label`, `.flex-center`, `.sr-only`, etc.) + `.app-layout`, `.main-content`, `.page-header`, `.section`, `.divider`. **Copy verbatim from the original frontend's `_base.scss`.**

#### `global.scss` — global entry point

```scss
@use 'variables' as *;
@use 'maps'      as *;
@use 'mixins'    as *;
@use 'base';

// Optional shared component classes (used by pages that haven't moved to modules yet)
@use 'components/buttons';
@use 'components/inputs';
@use 'components/cards';
@use 'components/badges';
@use 'components/tables';

// Toast, spinner, tooltip, dropdown, empty-state — copy from old frontend's global.scss
.toast-container { /* ... */ }
.toast           { /* ... */ }
.spinner         { /* ... */ }
.loading-overlay { /* ... */ }
.tooltip         { /* ... */ }
.dropdown        { /* ... */ }
.empty-state     { /* ... */ }
```

Component partials (`_buttons.scss`, `_inputs.scss`, etc.) are also copied verbatim from `old/Frontend/src/styles/components/` — they provide reusable class names (`.btn-primary`, `.badge-success`) that pages can drop in without owning their own SCSS module.

### 7. `src/app.tsx`

```tsx
import { Router } from '@solidjs/router'
import { FileRoutes } from '@solidjs/start/router'
import { Suspense } from 'solid-js'
import { QueryClient, QueryClientProvider } from '@tanstack/solid-query'
import { TokenRenewer } from './features/auth/TokenRenewer'
import './styles/global.scss'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <Router root={(props) => (
      <QueryClientProvider client={queryClient}>
        <TokenRenewer />
        <Suspense>{props.children}</Suspense>
      </QueryClientProvider>
    )}>
      <FileRoutes />
    </Router>
  )
}
```

### 8. `src/entry-client.tsx` (default SolidStart)

```tsx
import { mount, StartClient } from '@solidjs/start/client'
mount(() => <StartClient />, document.getElementById('app')!)
```

### 9. `src/entry-server.tsx` (default SolidStart)

```tsx
import { createHandler, StartServer } from '@solidjs/start/server'

export default createHandler(() => (
  <StartServer document={({ assets, children, scripts }) => (
    <html lang="bg">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        {assets}
      </head>
      <body>
        <div id="app">{children}</div>
        {scripts}
      </body>
    </html>
  )} />
))
```

---

## Why

- SolidStart's SSR + file-based routing comes free
- SCSS Modules with `additionalData` auto-inject — zero boilerplate in component files
- TanStack Query replaces both Redux client state and RTK Query server state cleanly
- No virtual DOM in Solid — fine-grained reactivity gives smaller bundles and faster runtime
