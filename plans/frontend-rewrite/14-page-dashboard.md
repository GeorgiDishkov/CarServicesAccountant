# Prompt: Dashboard Page (Solid + SCSS Module)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (stat cards, activity, quick links)

---

## Context

See [_context.md](./_context.md). Layout (11), Car (06), Repair (07), Employer (08) APIs must be done first.

---

## Task

Build the dashboard. 4 KPI stat cards, recent activity feed, quick action links.

---

## Implementation Steps

- [x] **1.** Create `src/routes/(protected)/dashboard.tsx`
- [x] **2.** Call `useCars`, `useRepairs`, `useEmployers` with minimal params to get totals
- [x] **3.** Derive stat values: total cars, active repairs (`!finished`), pending payments (`finished && !paid`), employees count
- [x] **4.** Build 4-card grid: each card has icon box, label, value; "В ремонт" card has accent border + glow
- [x] **5.** Two-column layout below: recent repairs list (left, wider) + quick links (right, 360px fixed)
- [x] **6.** Recent repairs: top 5 from `repairs.data`, dot indicator (green if finished, pulsing yellow if not)
- [x] **7.** Quick links: 4 buttons (Добави кола / Нов ремонт / Добави служител / Отчети) with Lucide icons + animated arrow on hover
- [x] **8.** Create `src/routes/(protected)/dashboard.module.scss`

---

## Verification

- [x] All 4 stat cards render — code-verified: `statCards()` returns 4 items in `<For>` loop
- [x] "В ремонт" card has the cyan accent border + cyan-glow text shadow on its value — code-verified: `accent: true` on the В ремонт entry, `statCard--accent` + `statValue--accent` classes set the border + glow
- [x] Cards lift on hover with the cyan-glow shadow — code-verified in `.statCard:hover` SCSS
- [ ] Recent repairs section shows 5 most recent rows _(requires live DB)_ — code-verified: `<For each={allRepairs().slice(0, 5)}>`
- [x] Quick link arrow icon translates 2px right on hover, becomes cyan — code-verified in `.quickLink:hover .quickArrow` SCSS
- [x] Activity dot pulses for in-progress repairs (yellow); stays solid for finished (green) — code-verified: `.activityDot--warning` animates `dot-pulse`, `.activityDot--success` has solid bg + box-shadow

---

## File: `src/routes/(protected)/dashboard.tsx`

```tsx
import { For, Show } from 'solid-js'
import { A } from '@solidjs/router'
import {
  Car, Wrench, CreditCard, Users, Plus, UserPlus,
  BarChart2, ArrowRight,
} from 'lucide-solid'
import clsx from 'clsx'
import { useCars }      from '@/features/api/car'
import { useRepairs }   from '@/features/api/repair'
import { useEmployers } from '@/features/api/employer'
import { CoreText }     from '@/components/ui'
import styles from './dashboard.module.scss'

export default function DashboardPage() {
  const cars      = useCars(() => ({ limit: 1 }))
  const repairs   = useRepairs(() => ({ limit: 100 }))
  const employers = useEmployers(() => ({ limit: 1 }))

  const totalCars       = () => cars.data?.total ?? 0
  const totalEmployees  = () => employers.data?.total ?? 0
  const allRepairs      = () => repairs.data?.repairs ?? repairs.data?.items ?? []
  const activeRepairs   = () => allRepairs().filter((r) => !r.finished).length
  const pendingPayments = () => allRepairs().filter((r) => r.finished && !r.paid).length

  const statCards = () => [
    { label: 'Всички коли',   value: totalCars(),       Icon: Car,        accent: false },
    { label: 'В ремонт',      value: activeRepairs(),   Icon: Wrench,     accent: true  },
    { label: 'Чакат плащане', value: pendingPayments(), Icon: CreditCard, accent: false },
    { label: 'Служители',     value: totalEmployees(),  Icon: Users,      accent: false },
  ]

  const quickLinks = [
    { label: 'Добави кола',     to: '/cars/add',      Icon: Plus },
    { label: 'Нов ремонт',      to: '/repairs/add',   Icon: Wrench },
    { label: 'Добави служител', to: '/employees/add', Icon: UserPlus },
    { label: 'Отчети',          to: '/reports',       Icon: BarChart2 },
  ]

  return (
    <div class={styles.page}>
      <div class={styles.pageHeader}>
        <CoreText variant="h2">Табло</CoreText>
        <CoreText variant="body-sm" color="muted">Преглед на дейността</CoreText>
      </div>

      {/* Stats */}
      <div class={styles.statsGrid}>
        <For each={statCards()}>
          {(stat) => (
            <div class={clsx(styles.statCard, stat.accent && styles['statCard--accent'])}>
              <div class={styles.statIcon}><stat.Icon size={18} /></div>
              <div>
                <p class={styles.statLabel}>{stat.label}</p>
                <p class={clsx(styles.statValue, stat.accent && styles['statValue--accent'])}>
                  {stat.value}
                </p>
              </div>
            </div>
          )}
        </For>
      </div>

      <div class={styles.columns}>
        {/* Recent repairs */}
        <div class={styles.card}>
          <div class={styles.cardHeader}>
            <CoreText variant="h4">Последни ремонти</CoreText>
            <A href="/repairs" class={styles.viewAll}>
              <CoreText variant="body-sm" color="accent">Всички</CoreText>
              <ArrowRight size={14} />
            </A>
          </div>
          <For each={allRepairs().slice(0, 5)}>
            {(r) => (
              <div class={styles.activityRow}>
                <div class={clsx(
                  styles.activityDot,
                  r.finished ? styles['activityDot--success'] : styles['activityDot--warning'],
                )} />
                <div class={styles.activityInfo}>
                  <CoreText variant="body-sm">{r.service?.[0] ?? 'Ремонт'}</CoreText>
                  <CoreText variant="caption" color="muted">{r.createDate}</CoreText>
                </div>
                <CoreText variant="body-sm" color={r.finished ? 'success' : 'warning'}>
                  {r.finished ? 'Завършен' : 'В процес'}
                </CoreText>
              </div>
            )}
          </For>
        </div>

        {/* Quick links */}
        <div class={styles.card}>
          <CoreText variant="h4" as="h3">Бързи действия</CoreText>
          <div class={styles.quickLinks}>
            <For each={quickLinks}>
              {(link) => (
                <A href={link.to} class={styles.quickLink}>
                  <div class={styles.quickIcon}><link.Icon size={18} /></div>
                  <CoreText variant="body-sm">{link.label}</CoreText>
                  <ArrowRight size={14} class={styles.quickArrow} />
                </A>
              )}
            </For>
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

## File: `src/routes/(protected)/dashboard.module.scss`

```scss
.page       { @include flex-col; gap: $space-xl; }
.pageHeader { @include flex-col; gap: $space-xs; }

.statsGrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: $space-lg;

  @include respond-to('lg') { grid-template-columns: repeat(2, 1fr); }
  @include respond-to('sm') { grid-template-columns: 1fr; }
}

.statCard {
  @include card-style;
  padding: $space-lg;
  display: flex;
  align-items: flex-start;
  gap: $space-md;
  transition: $transition-base;

  &:hover {
    transform: translateY(-2px);
    box-shadow: $shadow-card, $shadow-glow;
    border-color: $color-border-accent;
  }

  &--accent { border-color: $color-border-accent; }
}

.statIcon {
  @include flex-center;
  width: 38px; height: 38px;
  border-radius: $radius-md;
  background: rgba(0, 209, 255, 0.08);
  border: 1px solid rgba(0, 209, 255, 0.15);
  color: $color-accent-primary;
  flex-shrink: 0;
}

.statLabel { @include text-label; margin-bottom: $space-xs; }

.statValue {
  font-size: $font-size-2xl;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  letter-spacing: $letter-spacing-tight;
  line-height: 1;

  &--accent {
    color: $color-accent-primary;
    text-shadow: 0 0 20px rgba(0, 209, 255, 0.30);
  }
}

.columns {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: $space-lg;
  align-items: start;

  @include respond-to('lg') { grid-template-columns: 1fr; }
}

.card {
  @include card-style;
  padding: $space-lg;
  @include flex-col;
  gap: $space-md;
}

.cardHeader {
  @include flex-between;
  padding-bottom: $space-md;
  border-bottom: 1px solid $color-border-subtle;
}

.viewAll {
  @include flex-start;
  gap: 4px;
  color: $color-accent-primary;
  text-decoration: none;
}

.activityRow {
  @include flex-between;
  gap: $space-md;
  padding: $space-sm 0;
  border-bottom: 1px solid $color-border-subtle;
  &:last-child { border-bottom: none; }
}

.activityDot {
  width: 8px; height: 8px;
  border-radius: $radius-full;
  flex-shrink: 0;

  &--success { background: $color-success; box-shadow: 0 0 6px rgba(34, 197, 94, 0.50); }
  &--warning { background: $color-warning; animation: dot-pulse 2s ease-in-out infinite; }
}

@keyframes dot-pulse {
  0%, 100% { opacity: 1;    transform: scale(1); }
  50%      { opacity: 0.55; transform: scale(0.85); }
}

.activityInfo { flex: 1; min-width: 0; }

.quickLinks { @include flex-col; gap: $space-xs; }

.quickLink {
  @include flex-start;
  gap: $space-md;
  padding: $space-sm $space-md;
  border-radius: $radius-md;
  border: 1px solid transparent;
  text-decoration: none;
  color: $color-text-secondary;
  transition: $transition-fast;

  &:hover {
    background: rgba(0, 209, 255, 0.06);
    border-color: rgba(0, 209, 255, 0.18);
    color: $color-text-primary;

    .quickIcon  { color: $color-accent-primary; }
    .quickArrow { color: $color-accent-primary; transform: translateX(2px); }
  }
}

.quickIcon {
  @include flex-center;
  width: 32px; height: 32px;
  border-radius: $radius-sm;
  background: rgba(255, 255, 255, 0.04);
  color: $color-text-muted;
  transition: $transition-fast;
  flex-shrink: 0;
}

.quickArrow {
  margin-left: auto;
  color: $color-text-muted;
  transition: $transition-fast;
}
```
