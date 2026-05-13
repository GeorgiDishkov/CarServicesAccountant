# Prompt: Home Page (All Cars) — Solid + SCSS Module

> **Status**
> - [x] Implemented
> - [ ] Visually tested (list, loading, empty state, pagination)

---

## Context

See [_context.md](./_context.md). Layout (11), Car API (06) must be done first.

---

## Task

Build the home page — default landing page after login. Grid of car cards with pagination.

---

## Implementation Steps

- [x] **1.** Create `src/routes/(protected)/index.tsx`
- [x] **2.** Add `page` signal (default 1)
- [x] **3.** Call `useCars(() => ({ page: page(), limit: 20 }))`
- [x] **4.** Show spinner during `cars.isLoading`
- [x] **5.** Show error text on `cars.isError`
- [x] **6.** Header section: title, total count, "Добави кола" link button
- [x] **7.** Empty state when `items().length === 0` (use the global `.empty-state` classes)
- [x] **8.** Grid of car cards — 3 cols desktop, 2 cols tablet, 1 col mobile
- [x] **9.** Each card shows: car mark + model, car number, owner, phone (highlighted in accent color)
- [x] **10.** Pagination footer when `totalPages() > 1` — page X of Y + prev/next buttons
- [x] **11.** Create `src/routes/(protected)/index.module.scss`

---

## Verification

- [ ] After login, `/` shows the car list _(requires live DB)_
- [ ] Loading state shows spinner; empty state shows the "no cars" message _(requires live DB to exercise both branches)_ — code-verified: both branches present (`<Show when={!cars.isLoading}>` + `<Show when={items().length > 0} fallback={...empty-state...}>`)
- [ ] Hovering a car card lifts it (-2px translateY) and adds the dark glow shadow _(requires browser)_ — code-verified in `.card:hover` SCSS
- [x] Pagination only shows when there are 2+ pages — code-verified: `<Show when={totalPages() > 1}>`
- [x] Clicking "Add car" link navigates to `/cars/add` — code-verified: `<A href="/cars/add">`
- [x] Phone number is rendered in cyan accent color — code-verified: `<CoreText variant="body-sm" color="accent">{car.phoneNumber}</CoreText>`

---

## File: `src/routes/(protected)/index.tsx`

```tsx
import { createSignal, Show, For } from 'solid-js'
import { A } from '@solidjs/router'
import { Car, Plus } from 'lucide-solid'
import { CoreButton, CoreText } from '@/components/ui'
import { useCars } from '@/features/api/car'
import styles from './index.module.scss'

export default function HomePage() {
  const [page, setPage] = createSignal(1)
  const cars = useCars(() => ({ page: page(), limit: 20 }))

  const items      = () => cars.data?.data ?? cars.data?.items ?? []
  const total      = () => cars.data?.total ?? 0
  const totalPages = () => cars.data?.totalPages ?? Math.ceil(total() / 20)

  return (
    <Show
      when={!cars.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <Show when={!cars.isError} fallback={<CoreText color="error">Грешка при зареждане на колите</CoreText>}>
        <div class={styles.page}>

          {/* Header */}
          <div class={styles.header}>
            <div>
              <CoreText variant="h2">Всички коли</CoreText>
              <CoreText variant="body-sm" color="muted">{total()} превозни средства</CoreText>
            </div>
            <A href="/cars/add">
              <CoreButton variant="primary" leftIcon={<Plus size={15} />}>Добави кола</CoreButton>
            </A>
          </div>

          {/* List or empty state */}
          <Show
            when={items().length > 0}
            fallback={
              <div class="empty-state">
                <div class="empty-state__icon"><Car size={28} /></div>
                <p class="empty-state__title">Няма регистрирани коли</p>
                <p class="empty-state__description">Добавете първата кола с бутона горе вдясно</p>
              </div>
            }
          >
            <div class={styles.grid}>
              <For each={items()}>
                {(car) => (
                  <div class={styles.card}>
                    <div class={styles.cardHeader}>
                      <div class={styles.cardIcon}><Car size={18} /></div>
                      <div>
                        <CoreText variant="h4">{car.carMark} {car.carModel}</CoreText>
                        <CoreText variant="body-sm" color="muted" as="span">{car.carNumber}</CoreText>
                      </div>
                    </div>

                    <div class={styles.cardBody}>
                      <div class={styles.row}>
                        <CoreText variant="body-sm" color="muted">Собственик</CoreText>
                        <CoreText variant="body-sm">{car.owner}</CoreText>
                      </div>
                      <div class={styles.row}>
                        <CoreText variant="body-sm" color="muted">Телефон</CoreText>
                        <CoreText variant="body-sm" color="accent">{car.phoneNumber}</CoreText>
                      </div>
                    </div>
                  </div>
                )}
              </For>
            </div>

            <Show when={totalPages() > 1}>
              <div class={styles.pagination}>
                <CoreText variant="body-sm" color="muted">
                  Страница {page()} от {totalPages()} ({total()} коли)
                </CoreText>
                <div class={styles.pageControls}>
                  <CoreButton variant="ghost" size="sm" disabled={page() <= 1} onClick={() => setPage((p) => p - 1)}>
                    Назад
                  </CoreButton>
                  <CoreButton variant="ghost" size="sm" disabled={page() >= totalPages()} onClick={() => setPage((p) => p + 1)}>
                    Напред
                  </CoreButton>
                </div>
              </div>
            </Show>
          </Show>
        </div>
      </Show>
    </Show>
  )
}
```

---

## File: `src/routes/(protected)/index.module.scss`

```scss
.page    { @include flex-col; gap: $space-xl; }
.loading { @include flex-center; padding: $space-3xl; }

.header {
  @include flex-between;
  padding-bottom: $space-lg;
  border-bottom: 1px solid $color-border-subtle;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: $space-lg;

  @include respond-to('lg') { grid-template-columns: repeat(2, 1fr); }
  @include respond-to('sm') { grid-template-columns: 1fr; }
}

.card {
  @include card-style;
  padding: $space-lg;
  transition: $transition-base;
  cursor: pointer;

  &:hover {
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: $shadow-card, 0 8px 32px rgba(0, 0, 0, 0.35);
    transform: translateY(-2px);
  }
}

.cardHeader {
  @include flex-start;
  gap: $space-md;
  margin-bottom: $space-md;
  padding-bottom: $space-md;
  border-bottom: 1px solid $color-border-subtle;
}

.cardIcon {
  @include flex-center;
  width: 38px; height: 38px;
  border-radius: $radius-md;
  background: rgba(0, 209, 255, 0.08);
  border: 1px solid rgba(0, 209, 255, 0.15);
  color: $color-accent-primary;
  flex-shrink: 0;
}

.cardBody { @include flex-col; gap: $space-sm; }
.row      { @include flex-between; }

.pagination {
  @include flex-between;
  padding-top: $space-lg;
  border-top: 1px solid $color-border-subtle;
}

.pageControls { @include flex-start; gap: $space-sm; }
```
