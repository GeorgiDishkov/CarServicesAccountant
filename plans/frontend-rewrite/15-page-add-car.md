# Prompt: Add Car Page (Solid + SCSS Module)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (form sections, mark→model cascade, submit)

---

## Context

See [_context.md](./_context.md). Layout (11), Car API (06), UI components (09, 10) must be done first.

---

## Task

Build the add-car form. Three sections: owner, vehicle, build info. Mark → model is a cascading select using `carModels.json`.

---

## Implementation Steps

- [x] **1.** Copy `old/Frontend/src/data/carModels.json` to `frontend/src/data/carModels.json` verbatim
- [x] **2.** Create `src/routes/(protected)/cars/add.tsx`
- [x] **3.** Signals for each form field (owner, phoneNumber, carMark, carModel, carNumber, buildDate, carVIN, error)
- [x] **4.** Build `markOptions` from carModels (top-level make names)
- [x] **5.** `modelOptions` is a `createMemo` that filters carModels by current `carMark()`
- [x] **6.** When carMark changes, reset carModel to empty
- [x] **7.** Wire `useCreateCar()` mutation; submit handler navigates to `/` on success
- [x] **8.** Back button (chevron + "Назад") that calls `navigate(-1)`
- [x] **9.** 3 form sections (Owner / Vehicle / Build info) each in a `.section` card
- [x] **10.** Cancel + Submit buttons in `.actions` row
- [x] **11.** Error banner if mutation fails
- [x] **12.** Create `src/routes/(protected)/cars/add.module.scss`

---

## Verification

- [x] Mark select shows all makes from carModels.json — code-verified: `markOptions = carModels.map((m) => ({ value: m.make, label: m.make }))`
- [x] Selecting a mark populates the model select with that make's models only — code-verified: `modelOptions` createMemo filters carModels by current `carMark()`
- [x] Changing mark clears the model selection — code-verified: `onChange={(v) => { setCarMark(v); setCarModel(''); }}`
- [x] Model select is disabled until a mark is chosen — code-verified: `disabled={!carMark()}`
- [ ] Submitting saves and redirects to `/` _(requires live DB)_ — code-verified: `navigate('/')` after successful mutation
- [ ] Backend validation errors appear in the error banner _(requires live DB)_ — code-verified: `setError` on ApiError catch
- [x] Page max-width is 800px — code-verified: `.page { max-width: 800px; }`
- [x] Two-column form rows collapse to one column on mobile — code-verified: `.grid2 { @include respond-to('sm') { grid-template-columns: 1fr; } }`

---

## Setup

Copy `old/Frontend/src/data/carModels.json` to `src/data/carModels.json` verbatim. Structure: `[{ make: string, models: string[] }, ...]`.

---

## File: `src/routes/(protected)/cars/add.tsx`

```tsx
import { createSignal, createMemo, Show } from 'solid-js'
import { useNavigate } from '@solidjs/router'
import { ChevronLeft } from 'lucide-solid'
import { CoreButton, CoreInputField, SelectField, CoreText } from '@/components/ui'
import { useCreateCar } from '@/features/api/car'
import { ApiError } from '@/lib/api'
import carModels from '@/data/carModels.json'
import styles from './add.module.scss'

interface CarMake { make: string; models: string[] }

export default function AddCarPage() {
  const navigate  = useNavigate()
  const createCar = useCreateCar()

  const [owner,       setOwner]       = createSignal('')
  const [phoneNumber, setPhoneNumber] = createSignal('')
  const [carMark,     setCarMark]     = createSignal('')
  const [carModel,    setCarModel]    = createSignal('')
  const [carNumber,   setCarNumber]   = createSignal('')
  const [buildDate,   setBuildDate]   = createSignal('')
  const [carVIN,      setCarVIN]      = createSignal('')
  const [error,       setError]       = createSignal('')

  const markOptions = (carModels as CarMake[]).map((m) => ({ value: m.make, label: m.make }))

  const modelOptions = createMemo(() => {
    const found = (carModels as CarMake[]).find((m) => m.make === carMark())
    return found ? found.models.map((m) => ({ value: m, label: m })) : []
  })

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault()
    setError('')
    try {
      await createCar.mutateAsync({
        owner: owner(), phoneNumber: phoneNumber(),
        carMark: carMark(), carModel: carModel(), carNumber: carNumber(),
        buildDate: buildDate(), carVIN: carVIN() || undefined,
      })
      navigate('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка')
    }
  }

  return (
    <div class={styles.page}>
      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} />
        <span>Назад</span>
      </button>

      <CoreText variant="h2">Добави кола</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>

        {/* Section 1: Owner */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Информация за собственика</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Собственик" value={owner()} onInput={(e) => setOwner(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Телефон" type="tel" value={phoneNumber()} onInput={(e) => setPhoneNumber(e.currentTarget.value)} required fullWidth />
          </div>
        </div>

        {/* Section 2: Vehicle */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Информация за превозното средство</CoreText>
          <div class={styles.grid2}>
            <SelectField
              label="Марка"
              value={carMark()}
              onChange={(v) => { setCarMark(v); setCarModel('') }}
              options={markOptions}
              required
            />
            <SelectField
              label="Модел"
              value={carModel()}
              onChange={setCarModel}
              options={modelOptions()}
              disabled={!carMark()}
              required
            />
          </div>
          <CoreInputField
            label="Регистрационен номер"
            value={carNumber()}
            onInput={(e) => setCarNumber(e.currentTarget.value)}
            placeholder="CB 1234 AB"
            required fullWidth
          />
        </div>

        {/* Section 3: Build info */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Допълнителна информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Година на производство" type="date" value={buildDate()} onInput={(e) => setBuildDate(e.currentTarget.value)} fullWidth />
            <CoreInputField label="VIN номер (по избор)" value={carVIN()} onInput={(e) => setCarVIN(e.currentTarget.value)} fullWidth />
          </div>
        </div>

        {/* Actions */}
        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={createCar.isPending}>Добави кола</CoreButton>
        </div>
      </form>
    </div>
  )
}
```

---

## File: `src/routes/(protected)/cars/add.module.scss`

```scss
.page { @include flex-col; gap: $space-xl; max-width: 800px; }

.back {
  @include flex-start;
  gap: $space-xs;
  color: $color-text-muted;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  transition: $transition-fast;
  width: fit-content;

  &:hover { color: $color-text-primary; }
}

.form    { @include flex-col; gap: $space-xl; }

.section {
  @include card-style;
  padding: $space-lg;
  @include flex-col;
  gap: $space-lg;
}

.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: $space-md;

  @include respond-to('sm') { grid-template-columns: 1fr; }
}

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
