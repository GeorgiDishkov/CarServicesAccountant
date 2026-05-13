# Prompt: Payments Page + Reports Page (Solid + SCSS Modules)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (pending/paid sections, KPI cards, bar chart)

---

## Context

See [_context.md](./_context.md). Layout (11), Repair API (07), Cashbox API (08) must be done first.

---

## Task

Build the payments tracker and the financial reports page.

---

## Implementation Steps

### PaymentsPage

- [x] **1.** Create `src/routes/(protected)/payments.tsx`
- [x] **2.** Call `useRepairs(() => ({ limit: 100 }))` to get repairs
- [x] **3.** Derive: `pending = finished && !paid`, `paid = paid`
- [x] **4.** Wire `useFinishRepair()` mutation
- [x] **5.** Two summary cards at top (Чакат плащане / Платени) with counts + colored icons
- [x] **6.** Pending list: card per row with service name, price in accent, "Маркирай като платено" CoreButton
- [x] **7.** Clicking the button calls `finishRepair` with `paid: true, finished: true, endDate: now`
- [x] **8.** Empty state when no pending payments (CheckCircle icon + "Всички плащания са наредени")
- [x] **9.** Create `src/routes/(protected)/payments.module.scss`

### ReportsPage

- [x] **10.** Create `src/routes/(protected)/reports.tsx`
- [x] **11.** Pull `cashBoxId` from auth store, call `useCashbox(selectCashBoxId)`
- [x] **12.** Build 4 KPI cards (Приходи / Печалба / Ремонти / Разходи) — each with colored icon variant
- [x] **13.** Add the mock monthly bar chart (6 months) — replace with real data later
- [x] **14.** Bars use linear-gradient cyan → cyan-soft, with min height 4px and a glow shadow
- [x] **15.** Create `src/routes/(protected)/reports.module.scss`

---

## Verification

### Payments

- [x] Summary counts match — code-verified: `pending = r.finished && !r.paid`, `paid = r.paid`
- [ ] Clicking "Mark paid" updates the repair via API and the list refreshes _(requires live DB)_ — code-verified: calls `finishRepair` with `paid: true, finished: true, endDate: now`; tag invalidation triggers refetch
- [x] Empty state appears once all pending are cleared — code-verified: `<Show when={pending().length > 0} fallback={empty-state}>`
- [x] Price column shows in cyan accent — code-verified: `<CoreText variant="body" color="accent">`

### Reports

- [x] All 4 KPI cards render with the right icon colors — code-verified: `kpis()` returns 4 entries with `accent/success/warning/error` color keys; `.kpiIcon--{color}` SCSS class sets the right background/border/text colors
- [x] Bar chart heights are proportional to values — code-verified: `height: ${(m.value / maxVal) * 100}%`
- [x] Cards hover with the cyan glow shadow — code-verified in `.kpiCard:hover` SCSS

---

## PaymentsPage

### `src/routes/(protected)/payments.tsx`

```tsx
import { Show, For } from 'solid-js'
import { CreditCard, CheckCircle } from 'lucide-solid'
import clsx from 'clsx'
import { CoreButton, CoreText } from '@/components/ui'
import { useRepairs, useFinishRepair } from '@/features/api/repair'
import styles from './payments.module.scss'

export default function PaymentsPage() {
  const repairs      = useRepairs(() => ({ limit: 100 }))
  const finishRepair = useFinishRepair()

  const all     = () => repairs.data?.repairs ?? repairs.data?.items ?? []
  const pending = () => all().filter((r) => r.finished && !r.paid)
  const paid    = () => all().filter((r) => r.paid)

  return (
    <Show
      when={!repairs.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>

        <div class={styles.header}>
          <CoreText variant="h2">Плащания</CoreText>
        </div>

        <div class={styles.summaryGrid}>
          <SummaryCard label="Чакат плащане" value={pending().length} variant="warning" Icon={CreditCard} />
          <SummaryCard label="Платени"       value={paid().length}    variant="success" Icon={CheckCircle} />
        </div>

        <Show
          when={pending().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><CheckCircle size={28} /></div>
              <p class="empty-state__title">Всички плащания са наредени</p>
            </div>
          }
        >
          <div class={styles.section}>
            <CoreText variant="label" color="muted" as="p">Чакат плащане</CoreText>
            <div class={styles.list}>
              <For each={pending()}>
                {(r) => (
                  <div class={styles.paymentCard}>
                    <div class={styles.paymentInfo}>
                      <CoreText variant="body">{r.service?.[0]}</CoreText>
                      <CoreText variant="body-sm" color="muted">{r.service?.slice(1).join(', ')}</CoreText>
                    </div>
                    <div class={styles.paymentMeta}>
                      <CoreText variant="body" color="accent">{r.priceForLabor?.toFixed(2)} лв.</CoreText>
                      <CoreButton
                        size="sm"
                        variant="primary"
                        loading={finishRepair.isPending}
                        onClick={() => finishRepair.mutate({
                          repairID: r.id, paid: true, finished: true,
                          endDate:  r.endDate ?? new Date().toISOString(),
                        })}
                      >
                        Маркирай като платено
                      </CoreButton>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </Show>
  )
}

function SummaryCard(props: {
  label:   string
  value:   number
  variant: 'success' | 'warning'
  Icon:    (p: { size?: number }) => any
}) {
  return (
    <div class={styles.summaryCard}>
      <div class={clsx(styles.summaryIcon, styles[`summaryIcon--${props.variant}`])}>
        <props.Icon size={20} />
      </div>
      <div>
        <p class={styles.summaryLabel}>{props.label}</p>
        <p class={styles.summaryValue}>{props.value}</p>
      </div>
    </div>
  )
}
```

### `src/routes/(protected)/payments.module.scss`

```scss
.page    { @include flex-col; gap: $space-xl; }
.loading { @include flex-center; padding: $space-3xl; }

.header  {
  @include flex-between;
  padding-bottom: $space-lg;
  border-bottom: 1px solid $color-border-subtle;
}

.summaryGrid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: $space-lg;
  max-width: 600px;

  @include respond-to('sm') { grid-template-columns: 1fr; }
}

.summaryCard {
  @include card-style;
  padding: $space-lg;
  @include flex-start;
  gap: $space-md;
}

.summaryIcon {
  @include flex-center;
  width: 44px; height: 44px;
  border-radius: $radius-lg;
  flex-shrink: 0;

  &--warning { background: rgba(245, 185, 66, 0.10); border: 1px solid rgba(245, 185, 66, 0.25); color: $color-warning; }
  &--success { background: rgba(34, 197, 94, 0.10);  border: 1px solid rgba(34, 197, 94, 0.25);  color: $color-success; }
}

.summaryLabel { @include text-label; margin-bottom: $space-xs; }
.summaryValue {
  font-size: $font-size-2xl;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  line-height: 1;
}

.section { @include flex-col; gap: $space-md; }
.list    { @include flex-col; gap: $space-sm; }

.paymentCard {
  @include card-style;
  @include flex-between;
  padding: $space-md $space-lg;
  gap: $space-md;
}

.paymentInfo { flex: 1; min-width: 0; }
.paymentMeta { @include flex-start; gap: $space-md; flex-shrink: 0; }
```

---

## ReportsPage

### `src/routes/(protected)/reports.tsx`

```tsx
import { For } from 'solid-js'
import { DollarSign, TrendingUp, Wrench, TrendingDown } from 'lucide-solid'
import clsx from 'clsx'
import { CoreText } from '@/components/ui'
import { useCashbox } from '@/features/api/cashbox'
import { selectCashBoxId } from '@/stores/auth'
import styles from './reports.module.scss'

const MOCK_MONTHLY = [
  { month: 'Яну', value: 4200 }, { month: 'Фев', value: 3800 },
  { month: 'Мар', value: 5100 }, { month: 'Апр', value: 4700 },
  { month: 'Май', value: 6200 }, { month: 'Юни', value: 5800 },
]

export default function ReportsPage() {
  const cashbox = useCashbox(selectCashBoxId)
  const box = () => cashbox.data?.data

  const kpis = () => [
    { label: 'Приходи', value: box()?.totalAmount     ?? 0, Icon: DollarSign,   color: 'accent'  as const },
    { label: 'Печалба', value: box()?.profit          ?? 0, Icon: TrendingUp,   color: 'success' as const },
    { label: 'Ремонти', value: box()?.cost            ?? 0, Icon: Wrench,       color: 'warning' as const },
    { label: 'Разходи', value: box()?.additionalCosts ?? 0, Icon: TrendingDown, color: 'error'   as const },
  ]

  const maxVal = Math.max(...MOCK_MONTHLY.map((m) => m.value), 1)

  return (
    <div class={styles.page}>
      <CoreText variant="h2">Отчети</CoreText>

      <div class={styles.kpiGrid}>
        <For each={kpis()}>
          {(kpi) => (
            <div class={styles.kpiCard}>
              <div class={clsx(styles.kpiIcon, styles[`kpiIcon--${kpi.color}`])}>
                <kpi.Icon size={18} />
              </div>
              <p class={styles.kpiLabel}>{kpi.label}</p>
              <p class={styles.kpiValue}>{kpi.value.toFixed(2)} лв.</p>
            </div>
          )}
        </For>
      </div>

      <div class={styles.chartCard}>
        <CoreText variant="h4" as="h3">Месечни приходи</CoreText>
        <div class={styles.chart}>
          <For each={MOCK_MONTHLY}>
            {(m) => (
              <div class={styles.bar}>
                <div class={styles.barFill} style={{ height: `${(m.value / maxVal) * 100}%` }} />
                <span class={styles.barLabel}>{m.month}</span>
              </div>
            )}
          </For>
        </div>
      </div>
    </div>
  )
}
```

### `src/routes/(protected)/reports.module.scss`

```scss
.page { @include flex-col; gap: $space-xl; }

.kpiGrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: $space-lg;

  @include respond-to('lg') { grid-template-columns: repeat(2, 1fr); }
  @include respond-to('sm') { grid-template-columns: 1fr; }
}

.kpiCard {
  @include card-style;
  padding: $space-lg;
  @include flex-col;
  gap: $space-sm;
  transition: $transition-base;

  &:hover {
    transform: translateY(-2px);
    box-shadow: $shadow-card, $shadow-glow;
    border-color: $color-border-accent;
  }
}

.kpiIcon {
  @include flex-center;
  width: 38px; height: 38px;
  border-radius: $radius-md;
  flex-shrink: 0;

  &--accent  { background: rgba(0, 209, 255, 0.08);  border: 1px solid rgba(0, 209, 255, 0.15);  color: $color-accent-primary; }
  &--success { background: rgba(34, 197, 94, 0.08);  border: 1px solid rgba(34, 197, 94, 0.15);  color: $color-success; }
  &--warning { background: rgba(245, 185, 66, 0.08); border: 1px solid rgba(245, 185, 66, 0.15); color: $color-warning; }
  &--error   { background: rgba(255, 77, 79, 0.08);  border: 1px solid rgba(255, 77, 79, 0.15);  color: $color-error; }
}

.kpiLabel { @include text-label; }
.kpiValue {
  font-size: $font-size-xl;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  letter-spacing: $letter-spacing-tight;
}

.chartCard {
  @include card-style;
  padding: $space-lg;
  @include flex-col;
  gap: $space-lg;
}

.chart {
  display: flex;
  align-items: flex-end;
  gap: $space-md;
  height: 180px;
}

.bar {
  flex: 1;
  @include flex-col;
  align-items: center;
  justify-content: flex-end;
  gap: $space-xs;
  height: 100%;
}

.barFill {
  width: 100%;
  background: linear-gradient(180deg, $color-accent-primary, rgba(0, 209, 255, 0.35));
  border-radius: $radius-sm $radius-sm 0 0;
  min-height: 4px;
  transition: height $transition-slow;
  box-shadow: 0 0 8px rgba(0, 209, 255, 0.25);
}

.barLabel { font-size: $font-size-xs; color: $color-text-muted; }
```
