# Prompt: Repairs Page + Add Repair Page (Solid + SCSS Modules)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (list status badges, dynamic services/parts)

---

## Context

See [_context.md](./_context.md). Layout (11), Repair API (07), UI components (09, 10) must be done first.

---

## Task

Build the repairs list and the add-repair form.

---

## Implementation Steps

### RepairsPage (list)

- [x] **1.** Create `src/routes/(protected)/repairs/index.tsx`
- [x] **2.** Call `useRepairs(() => ({ page: 1, limit: 20 }))`
- [x] **3.** Show spinner during load, empty state with Wrench icon when no records
- [x] **4.** Page header with title, count, "Нова поправка" link button
- [x] **5.** Each row: status icon (CheckCircle if finished green, Wrench if active yellow), service text, status badge, price in accent color
- [x] **6.** Hover: card border lightens, translates 2px right
- [x] **7.** Create `src/routes/(protected)/repairs/index.module.scss`

### AddRepairPage

- [x] **8.** Create `src/routes/(protected)/repairs/add.tsx`
- [x] **9.** Top-level signals: carID, worker, labor, note, createDate, endDate, finished, paid, error
- [x] **10.** `createStore` for `services: string[]` (init: `['']`) and `parts: PartRow[]` (init: `[]`)
- [x] **11.** Add/remove handlers for services and parts using store array index syntax
- [x] **12.** Wire `useCreateRepair()` mutation
- [x] **13.** Submit handler maps strings → numbers for prices, filters empty service strings, navigates to `/repairs` on success
- [x] **14.** Form sections: Basic info / Services (dynamic rows) / Parts (dynamic rows) / Financial + notes
- [x] **15.** Checkboxes for finished/paid using global `.checkbox` styles
- [x] **16.** Create `src/routes/(protected)/repairs/add.module.scss`

---

## Verification

### RepairsPage

- [ ] List renders one row per repair from API _(requires live DB)_ — code-verified: `<For each={items()}>`
- [x] Status icons + badges match — code-verified: `r.finished ? CheckCircle/badge--success : Wrench/badge--warning`
- [x] Empty state visible when 0 repairs — code-verified: `<Show when={items().length > 0} fallback={empty-state}>`
- [x] "Нова поправка" button navigates to `/repairs/add` — code-verified: `<A href="/repairs/add">`

### AddRepairPage

- [x] Clicking "Add service" appends a new empty input row — code-verified: `addService = () => setServices(services.length, '')`
- [x] Clicking trash icon on a service row removes it (only visible when >1 service) — code-verified: `<Show when={services.length > 1}>` + `removeService`
- [x] Same for parts (three inputs per row: name, our price, client price) — code-verified: parts uses createStore + identical add/remove pattern; partRow grid has 3 inputs + remove btn
- [ ] Submitting creates a repair and navigates to `/repairs` _(requires live DB)_ — code-verified: `navigate('/repairs')` after `mutateAsync`
- [x] Empty service strings are stripped before sending — code-verified: `service: services.filter(Boolean)`
- [x] Part prices are sent as numbers, not strings — code-verified: `servicePrice: Number(p.servicePrice)`, `clientPrice: Number(p.clientPrice)`
- [x] Cancel button returns to previous page — code-verified: `onClick={() => navigate(-1)}`
- [x] Page max-width 900px — code-verified: `.page { max-width: 900px; }`

---

## RepairsPage

### `src/routes/(protected)/repairs/index.tsx`

```tsx
import { createSignal, Show, For } from 'solid-js'
import { A } from '@solidjs/router'
import { Wrench, CheckCircle, Plus } from 'lucide-solid'
import clsx from 'clsx'
import { CoreButton, CoreText } from '@/components/ui'
import { useRepairs } from '@/features/api/repair'
import styles from './index.module.scss'

export default function RepairsPage() {
  const [page] = createSignal(1)
  const repairs = useRepairs(() => ({ page: page(), limit: 20 }))

  const items = () => repairs.data?.repairs ?? repairs.data?.items ?? []
  const total = () => repairs.data?.total ?? 0

  return (
    <Show
      when={!repairs.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>
        <div class={styles.header}>
          <div>
            <CoreText variant="h2">Поправки</CoreText>
            <CoreText variant="body-sm" color="muted">{total()} записа</CoreText>
          </div>
          <A href="/repairs/add">
            <CoreButton variant="primary" leftIcon={<Plus size={15} />}>Нова поправка</CoreButton>
          </A>
        </div>

        <Show
          when={items().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><Wrench size={28} /></div>
              <p class="empty-state__title">Няма поправки</p>
            </div>
          }
        >
          <div class={styles.list}>
            <For each={items()}>
              {(r) => (
                <div class={styles.card}>
                  <div class={styles.cardLeft}>
                    <div class={clsx(
                      styles.statusIcon,
                      r.finished ? styles['statusIcon--done'] : styles['statusIcon--active'],
                    )}>
                      {r.finished ? <CheckCircle size={18} /> : <Wrench size={18} />}
                    </div>
                    <div>
                      <CoreText variant="body" as="p">{r.service?.[0] ?? 'Ремонт'}</CoreText>
                      <CoreText variant="caption" color="muted" as="span">
                        {r.service?.slice(1).join(', ')}
                      </CoreText>
                    </div>
                  </div>

                  <div class={styles.cardRight}>
                    <span class={`badge ${r.finished ? 'badge-success' : 'badge-warning'}`}>
                      {r.finished ? 'Завършен' : 'В процес'}
                    </span>
                    <CoreText variant="body-sm" color="accent">
                      {r.priceForLabor?.toFixed(2)} лв.
                    </CoreText>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </Show>
  )
}
```

### `src/routes/(protected)/repairs/index.module.scss`

```scss
.page    { @include flex-col; gap: $space-xl; }
.loading { @include flex-center; padding: $space-3xl; }

.header {
  @include flex-between;
  padding-bottom: $space-lg;
  border-bottom: 1px solid $color-border-subtle;
}

.list { @include flex-col; gap: $space-sm; }

.card {
  @include card-style;
  @include flex-between;
  padding: $space-md $space-lg;
  gap: $space-md;
  cursor: pointer;
  transition: $transition-base;

  &:hover { border-color: rgba(255, 255, 255, 0.12); transform: translateX(2px); }
}

.cardLeft  { @include flex-start; gap: $space-md; flex: 1; min-width: 0; }
.cardRight { @include flex-start; gap: $space-md; flex-shrink: 0; }

.statusIcon {
  @include flex-center;
  width: 36px; height: 36px;
  border-radius: $radius-md;
  flex-shrink: 0;

  &--done   { background: rgba(34, 197, 94, 0.10); border: 1px solid rgba(34, 197, 94, 0.25); color: $color-success; }
  &--active { background: rgba(245, 185, 66, 0.10); border: 1px solid rgba(245, 185, 66, 0.25); color: $color-warning; }
}
```

---

## AddRepairPage

### `src/routes/(protected)/repairs/add.tsx`

```tsx
import { createSignal, createStore, Show, For } from 'solid-js'
import { useNavigate } from '@solidjs/router'
import { ChevronLeft, Plus, Trash2 } from 'lucide-solid'
import { CoreButton, CoreInputField, CoreText } from '@/components/ui'
import { useCreateRepair } from '@/features/api/repair'
import { ApiError } from '@/lib/api'
import styles from './add.module.scss'

interface PartRow { partName: string; servicePrice: string; clientPrice: string }

export default function AddRepairPage() {
  const navigate     = useNavigate()
  const createRepair = useCreateRepair()

  const [carID,      setCarID]      = createSignal('')
  const [worker,     setWorker]     = createSignal('')
  const [labor,      setLabor]      = createSignal('')
  const [note,       setNote]       = createSignal('')
  const [createDate, setCreateDate] = createSignal('')
  const [endDate,    setEndDate]    = createSignal('')
  const [finished,   setFinished]   = createSignal(false)
  const [paid,       setPaid]       = createSignal(false)
  const [error,      setError]      = createSignal('')

  const [services, setServices] = createStore<string[]>([''])
  const [parts,    setParts]    = createStore<PartRow[]>([])

  const addService    = () => setServices(services.length, '')
  const removeService = (i: number) => setServices((s) => s.filter((_, idx) => idx !== i))

  const addPart    = () => setParts(parts.length, { partName: '', servicePrice: '', clientPrice: '' })
  const removePart = (i: number) => setParts((p) => p.filter((_, idx) => idx !== i))

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault()
    setError('')
    try {
      await createRepair.mutateAsync({
        carID:   carID(),
        service: services.filter(Boolean),
        parts:   parts.map((p) => ({
          partName:     p.partName,
          servicePrice: Number(p.servicePrice),
          clientPrice:  Number(p.clientPrice),
        })),
        priceForLabor:    Number(labor()),
        note:             note(),
        createDate:       createDate(),
        endDate:          endDate() || undefined,
        finished:         finished(),
        paid:             paid(),
        companyHoldRepairs: false,
        worker:           worker(),
      })
      navigate('/repairs')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка')
    }
  }

  return (
    <div class={styles.page}>
      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} /><span>Назад</span>
      </button>

      <CoreText variant="h2">Нова поправка</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>

        {/* Basic info */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Основна информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="ID на кола" value={carID()} onInput={(e) => setCarID(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Техник" value={worker()} onInput={(e) => setWorker(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Дата на приемане" type="date" value={createDate()} onInput={(e) => setCreateDate(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Дата на завършване" type="date" value={endDate()} onInput={(e) => setEndDate(e.currentTarget.value)} fullWidth />
          </div>
        </div>

        {/* Services */}
        <div class={styles.section}>
          <div class={styles.sectionHeader}>
            <CoreText variant="label" color="muted" as="p">Услуги</CoreText>
            <CoreButton type="button" variant="ghost" size="sm" leftIcon={<Plus size={13} />} onClick={addService}>
              Добави услуга
            </CoreButton>
          </div>
          <For each={services}>
            {(s, i) => (
              <div class={styles.serviceRow}>
                <CoreInputField
                  value={s}
                  onInput={(e) => setServices(i(), e.currentTarget.value)}
                  placeholder="Описание на услугата"
                  fullWidth
                />
                <Show when={services.length > 1}>
                  <CoreButton type="button" variant="ghost" size="sm" onClick={() => removeService(i())}>
                    <Trash2 size={14} />
                  </CoreButton>
                </Show>
              </div>
            )}
          </For>
        </div>

        {/* Parts */}
        <div class={styles.section}>
          <div class={styles.sectionHeader}>
            <CoreText variant="label" color="muted" as="p">Части</CoreText>
            <CoreButton type="button" variant="ghost" size="sm" leftIcon={<Plus size={13} />} onClick={addPart}>
              Добави част
            </CoreButton>
          </div>
          <For each={parts}>
            {(p, i) => (
              <div class={styles.partRow}>
                <CoreInputField value={p.partName} onInput={(e) => setParts(i(), 'partName', e.currentTarget.value)} placeholder="Наименование" fullWidth />
                <CoreInputField value={p.servicePrice} onInput={(e) => setParts(i(), 'servicePrice', e.currentTarget.value)} placeholder="Цена за нас" type="number" fullWidth />
                <CoreInputField value={p.clientPrice} onInput={(e) => setParts(i(), 'clientPrice', e.currentTarget.value)} placeholder="Цена за клиент" type="number" fullWidth />
                <CoreButton type="button" variant="ghost" size="sm" onClick={() => removePart(i())}>
                  <Trash2 size={14} />
                </CoreButton>
              </div>
            )}
          </For>
          <Show when={parts.length === 0}>
            <CoreText variant="body-sm" color="muted">Няма добавени части</CoreText>
          </Show>
        </div>

        {/* Financial + Notes */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Финансово и бележки</CoreText>
          <CoreInputField label="Цена за труд (лв.)" type="number" value={labor()} onInput={(e) => setLabor(e.currentTarget.value)} fullWidth />
          <textarea
            class="textarea"
            placeholder="Бележки..."
            value={note()}
            onInput={(e) => setNote(e.currentTarget.value)}
            rows={3}
          />
          <div class={styles.checkboxRow}>
            <label class="checkbox">
              <input type="checkbox" checked={finished()} onChange={(e) => setFinished(e.currentTarget.checked)} />
              <span class="checkbox__label">Завършена</span>
            </label>
            <label class="checkbox">
              <input type="checkbox" checked={paid()} onChange={(e) => setPaid(e.currentTarget.checked)} />
              <span class="checkbox__label">Платена</span>
            </label>
          </div>
        </div>

        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={createRepair.isPending}>Запази поправката</CoreButton>
        </div>
      </form>
    </div>
  )
}
```

### `src/routes/(protected)/repairs/add.module.scss`

```scss
.page { @include flex-col; gap: $space-xl; max-width: 900px; }

.back {
  @include flex-start;
  gap: $space-xs;
  color: $color-text-muted;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  background: none; border: none; cursor: pointer; padding: 0;
  transition: $transition-fast;
  width: fit-content;
  &:hover { color: $color-text-primary; }
}

.form    { @include flex-col; gap: $space-xl; }

.section {
  @include card-style;
  padding: $space-lg;
  @include flex-col;
  gap: $space-md;
}

.sectionHeader { @include flex-between; }

.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: $space-md;
  @include respond-to('sm') { grid-template-columns: 1fr; }
}

.serviceRow { @include flex-start; gap: $space-sm; }

.partRow {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr auto;
  gap: $space-sm;
  align-items: flex-end;
  @include respond-to('md') { grid-template-columns: 1fr 1fr; }
}

.checkboxRow { @include flex-start; gap: $space-lg; }

.actions {
  @include flex-start;
  justify-content: flex-end;
  gap: $space-sm;
}

.errorBanner {
  background: rgba(255, 77, 79, 0.10);
  border: 1px solid rgba(255, 77, 79, 0.35);
  border-radius: $radius-md;
  padding: $space-sm $space-md;
  font-size: $font-size-sm;
  color: $color-error;
}
```
