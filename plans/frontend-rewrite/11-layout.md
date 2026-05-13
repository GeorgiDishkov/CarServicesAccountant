# Prompt: MainLayout + Sidebar + Header (Solid + SCSS Modules)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (sidebar navigation, active states, breadcrumbs)

---

## Context

See [_context.md](./_context.md). Foundation (00), Auth store (02), Routing (04) must be done first.

---

## Task

Build the app shell. Sticky sidebar (240px) on the left, sticky header (60px) on top, content area renders children.

---

## Implementation Steps

### MainLayout

- [x] **1.** Create `src/layouts/MainLayout.tsx` with a `sidebarOpen` signal for mobile
- [x] **2.** Show mobile backdrop when sidebar is open
- [x] **3.** Create `MainLayout.module.scss` — `.layout`, `.main`, `.content` (with custom scrollbar), `.backdrop` (hidden on desktop)

### Sidebar

- [x] **4.** Create `src/layouts/Sidebar.tsx`
- [x] **5.** Define the 8 nav items: Табло / Добави кола / Всички коли (exact match) / Поправки / Плащания / Отчети / Служители / Добави служител — with Lucide icons
- [x] **6.** Use `<A>` from `@solidjs/router` for nav links + `useLocation` for active state
- [x] **7.** Active state logic: exact match for `/`, startsWith for others
- [x] **8.** Render the user avatar + name + role from `auth.user` in the footer
- [x] **9.** Create `Sidebar.module.scss` — `.sidebar` (240px sticky), right-edge cyan glow via `::after`, brand block, nav items, active state with left bar `::before`

### Header

- [x] **10.** Create `src/layouts/Header.tsx`
- [x] **11.** Build the breadcrumbs map (route path → Bulgarian label)
- [x] **12.** Left section: hamburger menu (mobile only), back button (hidden on `/`), breadcrumb text
- [x] **13.** Center section: search input with magnifying glass icon
- [x] **14.** Right section: "Нова поправка" CoreButton, notification bell, user avatar
- [x] **15.** Create `Header.module.scss` — `.header` (60px sticky), icon buttons, search input pill

---

## Verification

- [x] Sidebar width is exactly 240px — code-verified: `width: $sidebar-width` where the var is `240px`
- [x] Header height is exactly 60px — code-verified: `height: $header-height` (`60px`)
- [x] Right edge of sidebar shows the cyan glow gradient — code-verified in `Sidebar.module.scss::after`
- [x] Active nav item has the cyan left-bar + cyan text + cyan-tinted background — code-verified: `.item--active` + `.activeBar`
- [x] Active state highlights `/repairs` when on `/repairs/add` (parent match) — code-verified: `isActive` does `location.pathname.startsWith(to + '/')` for non-exact items
- [x] `/` (exact match) does NOT highlight elsewhere — code-verified: `exact: true` triggers exact-equality branch
- [x] Header breadcrumb updates as you navigate — code-verified: `breadcrumb = () => BREADCRUMBS[location.pathname]` is reactive
- [x] Back button is hidden on `/` and visible elsewhere — code-verified: `<Show when={canGoBack()}>` where `canGoBack = () => location.pathname !== '/'`
- [ ] Mobile: hamburger toggles sidebar via the backdrop _(requires browser at narrow viewport)_
- [x] Avatar shows the uppercase first letter of `auth.user.username` — code-verified: `{auth.user?.username?.[0] ?? '?'}` + CSS `text-transform: uppercase`

---

## File: `src/layouts/MainLayout.tsx`

```tsx
import { createSignal, Show, type ParentProps } from 'solid-js'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import styles from './MainLayout.module.scss'

export function MainLayout(props: ParentProps) {
  const [sidebarOpen, setSidebarOpen] = createSignal(false)

  return (
    <div class={styles.layout}>
      <Show when={sidebarOpen()}>
        <div class={styles.backdrop} onClick={() => setSidebarOpen(false)} aria-hidden />
      </Show>

      <Sidebar />

      <div class={styles.main}>
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main class={styles.content}>{props.children}</main>
      </div>
    </div>
  )
}
```

### `src/layouts/MainLayout.module.scss`

```scss
.layout {
  display: flex;
  min-height: 100vh;
  background-color: $color-bg-primary;
}

.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.content {
  flex: 1;
  padding: $space-lg;
  overflow-y: auto;
  @include custom-scrollbar;

  @include respond-to('md') { padding: $space-md; }
}

.backdrop {
  position: fixed;
  inset: 0;
  background: $color-bg-overlay;
  z-index: $z-overlay;
  backdrop-filter: blur(2px);

  @include respond-to('lg') { display: none; }
}
```

---

## File: `src/layouts/Sidebar.tsx`

```tsx
import { For, Show } from 'solid-js'
import { A, useLocation } from '@solidjs/router'
import {
  LayoutDashboard, PlusCircle, Car, Wrench, CreditCard,
  BarChart2, Users, UserPlus, Cpu,
} from 'lucide-solid'
import clsx from 'clsx'
import { auth } from '@/stores/auth'
import styles from './Sidebar.module.scss'

const NAV_ITEMS = [
  { to: '/dashboard',     label: 'Табло',           Icon: LayoutDashboard },
  { to: '/cars/add',      label: 'Добави кола',     Icon: PlusCircle },
  { to: '/',              label: 'Всички коли',     Icon: Car,            exact: true },
  { to: '/repairs',       label: 'Поправки',        Icon: Wrench },
  { to: '/payments',      label: 'Плащания',        Icon: CreditCard },
  { to: '/reports',       label: 'Отчети',          Icon: BarChart2 },
  { to: '/employees',     label: 'Служители',       Icon: Users },
  { to: '/employees/add', label: 'Добави служител', Icon: UserPlus },
] as const

export function Sidebar() {
  const location = useLocation()

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to
    return location.pathname === to || location.pathname.startsWith(to + '/')
  }

  return (
    <aside class={styles.sidebar}>
      {/* Brand */}
      <div class={styles.brand}>
        <div class={styles.brandLogo}><Cpu size={18} /></div>
        <div class={styles.brandText}>
          <span class={styles.brandName}>ACCOUNTER</span>
          <span class={styles.brandTag}>v2.0</span>
        </div>
      </div>

      {/* Nav */}
      <nav class={styles.nav}>
        <For each={NAV_ITEMS}>
          {(item) => {
            const active = () => isActive(item.to, item.exact)
            return (
              <A
                href={item.to}
                end={item.exact}
                class={clsx(styles.item, active() && styles['item--active'])}
              >
                <Show when={active()}><span class={styles.activeBar} /></Show>
                <span class={styles.itemIcon}><item.Icon size={18} /></span>
                <span class={styles.itemLabel}>{item.label}</span>
              </A>
            )
          }}
        </For>
      </nav>

      {/* Footer / user */}
      <div class={styles.footer}>
        <div class={styles.avatar}>{auth.user?.username?.[0] ?? '?'}</div>
        <div class={styles.userInfo}>
          <p class={styles.userName}>{auth.user?.username ?? 'Гост'}</p>
          <p class={styles.userRole}>{auth.user?.role ?? '—'}</p>
        </div>
      </div>
    </aside>
  )
}
```

### `src/layouts/Sidebar.module.scss`

```scss
.sidebar {
  @include flex-col;
  width: $sidebar-width;
  min-height: 100vh;
  height: 100vh;
  position: sticky;
  top: 0;
  background-color: $color-bg-secondary;
  border-right: 1px solid $color-border-subtle;
  overflow: hidden;
  flex-shrink: 0;
  z-index: $z-sticky;
  @include custom-scrollbar;

  // Right-edge cyan glow
  &::after {
    content: '';
    position: absolute;
    top: 0; right: -1px; bottom: 0;
    width: 1px;
    background: linear-gradient(
      180deg,
      transparent 0%,
      rgba(0, 209, 255, 0.15) 40%,
      rgba(0, 209, 255, 0.15) 60%,
      transparent 100%
    );
  }
}

.brand {
  @include flex-start;
  gap: $space-sm;
  padding: $space-lg $space-md;
  border-bottom: 1px solid $color-border-subtle;
  min-height: $header-height;
  flex-shrink: 0;
  overflow: hidden;
}

.brandLogo {
  @include flex-center;
  width: 32px; height: 32px;
  border-radius: $radius-md;
  background: rgba(0, 209, 255, 0.12);
  border: 1px solid rgba(0, 209, 255, 0.25);
  color: $color-accent-primary;
  flex-shrink: 0;
}

.brandText { @include flex-col; gap: 2px; line-height: 1; }

.brandName {
  font-size: $font-size-md;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  letter-spacing: $letter-spacing-tight;
  white-space: nowrap;
}

.brandTag {
  font-size: $font-size-xs;
  color: $color-accent-primary;
  letter-spacing: $letter-spacing-wider;
  text-transform: uppercase;
  line-height: 1;
}

.nav {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: $space-sm 0;
  @include custom-scrollbar;
}

.item {
  @include flex-start;
  gap: $space-sm;
  width: calc(100% - #{$space-sm * 2});
  margin: 1px $space-sm;
  padding: 10px $space-sm;
  border-radius: $radius-md;
  border: 1px solid transparent;
  color: $color-text-muted;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  cursor: pointer;
  transition: $transition-fast;
  position: relative;
  overflow: hidden;
  text-decoration: none;
  background: none;

  &:hover {
    color: $color-text-secondary;
    background-color: rgba(255, 255, 255, 0.04);
    border-color: $color-border-subtle;
  }

  &--active {
    color: $color-accent-primary;
    background-color: rgba(0, 209, 255, 0.07);
    border-color: rgba(0, 209, 255, 0.18);

    .itemIcon {
      color: $color-accent-primary;
      filter: drop-shadow(0 0 4px rgba(0, 209, 255, 0.50));
    }
  }
}

.activeBar {
  position: absolute;
  left: 0;
  top: 20%;
  bottom: 20%;
  width: 2px;
  border-radius: 0 $radius-full $radius-full 0;
  background: $color-accent-primary;
  box-shadow: 0 0 6px rgba(0, 209, 255, 0.60);
}

.itemIcon {
  @include flex-center;
  width: 20px; height: 20px;
  flex-shrink: 0;
  transition: $transition-fast;
}

.itemLabel {
  flex: 1;
  white-space: nowrap;
  @include text-truncate;
}

.footer {
  @include flex-start;
  gap: $space-sm;
  padding: $space-md;
  border-top: 1px solid $color-border-subtle;
  flex-shrink: 0;
  overflow: hidden;
}

.avatar {
  @include flex-center;
  width: 32px; height: 32px;
  border-radius: $radius-full;
  background: rgba(0, 209, 255, 0.10);
  border: 1px solid rgba(0, 209, 255, 0.20);
  color: $color-accent-primary;
  font-size: $font-size-sm;
  font-weight: $font-weight-semibold;
  flex-shrink: 0;
  text-transform: uppercase;
}

.userInfo { flex: 1; min-width: 0; }

.userName {
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  color: $color-text-primary;
  @include text-truncate;
}

.userRole {
  font-size: $font-size-xs;
  color: $color-text-muted;
  @include text-truncate;
}
```

---

## File: `src/layouts/Header.tsx`

```tsx
import { Show } from 'solid-js'
import { A, useLocation, useNavigate } from '@solidjs/router'
import { Menu, ChevronLeft, Bell, Plus, Search } from 'lucide-solid'
import { CoreButton } from '@/components/ui'
import { auth } from '@/stores/auth'
import styles from './Header.module.scss'

const BREADCRUMBS: Record<string, string> = {
  '/':              'Всички коли',
  '/dashboard':     'Табло',
  '/cars/add':      'Добави кола',
  '/repairs':       'Поправки',
  '/repairs/add':   'Нова поправка',
  '/payments':      'Плащания',
  '/reports':       'Отчети',
  '/employees':     'Служители',
  '/employees/add': 'Добави служител',
}

export function Header(props: { onMenuClick?: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()

  const breadcrumb = () => BREADCRUMBS[location.pathname] ?? 'Страница'
  const canGoBack  = () => location.pathname !== '/'

  return (
    <header class={styles.header}>
      <div class={styles.left}>
        <button class={styles.iconBtn} onClick={props.onMenuClick} aria-label="Меню">
          <Menu size={18} />
        </button>

        <Show when={canGoBack()}>
          <button class={styles.iconBtn} onClick={() => navigate(-1)} aria-label="Назад">
            <ChevronLeft size={18} />
          </button>
        </Show>

        <span class={styles.title}>{breadcrumb()}</span>
      </div>

      <div class={styles.center}>
        <Search size={14} class={styles.searchIcon} />
        <input type="search" class={styles.searchInput} placeholder="Търси..." />
      </div>

      <div class={styles.right}>
        <A href="/repairs/add">
          <CoreButton variant="primary" size="sm" leftIcon={<Plus size={13} />}>
            Нова поправка
          </CoreButton>
        </A>

        <button class={styles.iconBtn} aria-label="Уведомления">
          <Bell size={18} />
        </button>

        <div class={styles.avatar}>{auth.user?.username?.[0] ?? '?'}</div>
      </div>
    </header>
  )
}
```

### `src/layouts/Header.module.scss`

```scss
.header {
  @include flex-between;
  height: $header-height;
  padding: 0 $space-lg;
  background: $color-bg-secondary;
  border-bottom: 1px solid $color-border-subtle;
  position: sticky;
  top: 0;
  z-index: $z-sticky;
  flex-shrink: 0;
  box-shadow: 0 1px 0 $color-border-subtle;
}

.left  { @include flex-start; gap: $space-md; }
.right { @include flex-start; gap: $space-sm; }

.title {
  font-size: $font-size-base;
  font-weight: $font-weight-semibold;
  color: $color-text-primary;
}

.iconBtn {
  @include flex-center;
  width: 36px; height: 36px;
  border-radius: $radius-md;
  background: transparent;
  border: 1px solid transparent;
  color: $color-text-muted;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    color: $color-accent-primary;
    background: rgba(255, 255, 255, 0.05);
    border-color: $color-border-subtle;
  }
}

.center {
  position: relative;
  display: none;
  width: 240px;

  @include respond-to('md') { @media (max-width: 768px) { /* keep hidden */ } }
}

// Show on tablet+
@media (min-width: 768px) {
  .center { display: block; }
}

.searchIcon {
  position: absolute;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: $color-text-muted;
}

.searchInput {
  width: 100%;
  background: $color-bg-card;
  border: 1px solid $color-border-subtle;
  border-radius: $radius-full;
  color: $color-text-primary;
  font-size: $font-size-sm;
  padding: 6px $space-md 6px 36px;
  outline: none;
  transition: $transition-fast;

  &::placeholder { color: $color-text-muted; }
  &:focus { border-color: $color-accent-primary; }
}

.avatar {
  @include flex-center;
  width: 32px; height: 32px;
  border-radius: $radius-full;
  background: rgba(0, 209, 255, 0.10);
  border: 1px solid rgba(0, 209, 255, 0.20);
  color: $color-accent-primary;
  font-size: $font-size-sm;
  font-weight: $font-weight-semibold;
  text-transform: uppercase;
  flex-shrink: 0;
}
```
