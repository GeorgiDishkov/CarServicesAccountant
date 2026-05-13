# Prompt: Employees Page + Add Employee Page (Solid + SCSS Modules)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (avatar grid, password mismatch error)

---

## Context

See [_context.md](./_context.md). Layout (11), Employer API (08), Auth API (05), UI components (09, 10) must be done first.

---

## Task

Build the employees grid and the add-employee form.

---

## Implementation Steps

### EmployeesPage (list)

- [x] **1.** Create `src/routes/(protected)/employees/index.tsx`
- [x] **2.** Call `useEmployers(() => ({}))`
- [x] **3.** Spinner during load; empty state with Users icon
- [x] **4.** Page header with count + "Добави служител" link button
- [x] **5.** Grid layout (3/2/1 cols by breakpoint)
- [x] **6.** Each card: avatar circle (first letter, uppercase, cyan border) + role badge + name + email + phone
- [x] **7.** Role badge: `badge-accent` for admin/manager, `badge-neutral` for employee/company; labels translated to Bulgarian via `ROLE_LABELS` map
- [x] **8.** Create `src/routes/(protected)/employees/index.module.scss`

### AddEmployeePage

- [x] **9.** Create `src/routes/(protected)/employees/add.tsx`
- [x] **10.** Signals for username, phoneNumber, email, role, password, rePassword, showPass, error
- [x] **11.** `createMemo` for `passwordMismatch` (used to gate submit + show inline error)
- [x] **12.** Wire `useRegisterEmployer()` mutation
- [x] **13.** Submit handler pulls `companyID` from `selectCompanyId()`, navigates to `/employees` on success
- [x] **14.** Two form sections: Personal info / Access (with eye-toggle on password)
- [x] **15.** Confirm-password field shows inline `error` prop when mismatch
- [x] **16.** Submit CoreButton is disabled while `passwordMismatch()` is true
- [x] **17.** Create `src/routes/(protected)/employees/add.module.scss`

---

## Verification

### EmployeesPage

- [ ] All employers from the API render as cards _(requires live DB)_ — code-verified: `<For each={items()}>`
- [x] Avatar shows uppercase first letter — code-verified: `{emp.username?.[0]?.toUpperCase() ?? '?'}` + CSS `text-transform: uppercase`
- [x] Admin/manager badges are cyan; employee badges are neutral gray — code-verified: `isAdmin ? badge--accent : badge--neutral`
- [x] Cards lift -2px on hover with shadow — code-verified in `.card:hover` SCSS

### AddEmployeePage

- [x] Passwords mismatch shows "Паролите не съвпадат" inline AND disables submit — code-verified: `passwordMismatch` createMemo + `error={passwordMismatch() ? 'Паролите не съвпадат' : undefined}` + `disabled={passwordMismatch()}`
- [x] Eye toggle reveals/hides password — code-verified: `showPass` signal + `type={showPass() ? 'text' : 'password'}` on both fields
- [x] On success, redirects to `/employees` — code-verified: `navigate('/employees')` after `mutateAsync`
- [x] Backend errors (e.g. duplicate email) show in the red error banner — code-verified: `setError` on `ApiError` catch
- [x] `companyID` is auto-populated from the auth store — code-verified: `companyID: selectCompanyId() ?? ''`

---

## EmployeesPage

### `src/routes/(protected)/employees/index.tsx`

```tsx
import { Show, For } from 'solid-js'
import { A } from '@solidjs/router'
import { Users, Plus } from 'lucide-solid'
import { CoreButton, CoreText } from '@/components/ui'
import { useEmployers } from '@/features/api/employer'
import styles from './index.module.scss'

const ROLE_LABELS: Record<string, string> = {
  employee: 'Служител',
  manager:  'Мениджър',
  admin:    'Администратор',
  company:  'Компания',
}

export default function EmployeesPage() {
  const employers = useEmployers(() => ({}))

  const items = () => employers.data?.employers ?? employers.data?.items ?? []
  const total = () => employers.data?.total ?? 0

  return (
    <Show
      when={!employers.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>

        <div class={styles.header}>
          <div>
            <CoreText variant="h2">Служители</CoreText>
            <CoreText variant="body-sm" color="muted">{total()} члена</CoreText>
          </div>
          <A href="/employees/add">
            <CoreButton variant="primary" leftIcon={<Plus size={15} />}>Добави служител</CoreButton>
          </A>
        </div>

        <Show
          when={items().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><Users size={28} /></div>
              <p class="empty-state__title">Няма служители</p>
            </div>
          }
        >
          <div class={styles.grid}>
            <For each={items()}>
              {(emp) => {
                const initial    = emp.username?.[0]?.toUpperCase() ?? '?'
                const roleLabel  = ROLE_LABELS[emp.role] ?? emp.role
                const badgeClass = emp.role === 'admin' || emp.role === 'manager' ? 'badge-accent' : 'badge-neutral'

                return (
                  <div class={styles.card}>
                    <div class={styles.cardTop}>
                      <div class={styles.avatar}>{initial}</div>
                      <span class={`badge ${badgeClass}`}>{roleLabel}</span>
                    </div>
                    <CoreText variant="h4" as="h3">{emp.username}</CoreText>
                    <div class={styles.contactInfo}>
                      <CoreText variant="body-sm" color="muted">{emp.email}</CoreText>
                      <Show when={emp.phoneNumber}>
                        <CoreText variant="body-sm" color="accent">{emp.phoneNumber}</CoreText>
                      </Show>
                    </div>
                  </div>
                )
              }}
            </For>
          </div>
        </Show>
      </div>
    </Show>
  )
}
```

### `src/routes/(protected)/employees/index.module.scss`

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
  @include flex-col;
  gap: $space-md;
  transition: $transition-base;

  &:hover {
    transform: translateY(-2px);
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: $shadow-card, 0 8px 32px rgba(0, 0, 0, 0.35);
  }
}

.cardTop { @include flex-between; }

.avatar {
  @include flex-center;
  width: 48px; height: 48px;
  border-radius: $radius-full;
  background: rgba(0, 209, 255, 0.10);
  border: 2px solid rgba(0, 209, 255, 0.25);
  color: $color-accent-primary;
  font-size: $font-size-lg;
  font-weight: $font-weight-bold;
  text-transform: uppercase;
  flex-shrink: 0;
}

.contactInfo { @include flex-col; gap: $space-xs; }
```

---

## AddEmployeePage

### `src/routes/(protected)/employees/add.tsx`

```tsx
import { createSignal, createMemo, Show } from 'solid-js'
import { useNavigate } from '@solidjs/router'
import { ChevronLeft, Eye, EyeOff } from 'lucide-solid'
import { CoreButton, CoreInputField, SelectField, CoreText } from '@/components/ui'
import { useRegisterEmployer } from '@/features/api/auth'
import { selectCompanyId } from '@/stores/auth'
import { ApiError } from '@/lib/api'
import styles from './add.module.scss'

const ROLE_OPTIONS = [
  { value: 'employee', label: 'Служител' },
  { value: 'manager',  label: 'Мениджър' },
  { value: 'admin',    label: 'Администратор' },
]

export default function AddEmployeePage() {
  const navigate = useNavigate()
  const register = useRegisterEmployer()

  const [username,    setUsername]    = createSignal('')
  const [phoneNumber, setPhoneNumber] = createSignal('')
  const [email,       setEmail]       = createSignal('')
  const [role,        setRole]        = createSignal('employee')
  const [password,    setPassword]    = createSignal('')
  const [rePassword,  setRePassword]  = createSignal('')
  const [showPass,    setShowPass]    = createSignal(false)
  const [error,       setError]       = createSignal('')

  const passwordMismatch = createMemo(() => !!rePassword() && password() !== rePassword())

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault()
    setError('')
    if (passwordMismatch()) return
    try {
      await register.mutateAsync({
        username:    username(), phoneNumber: phoneNumber(),
        email:       email(),    role:        role(),
        password:    password(), rePassword:  rePassword(),
        companyID:   selectCompanyId() ?? '',
      })
      navigate('/employees')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка')
    }
  }

  return (
    <div class={styles.page}>

      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} /><span>Назад</span>
      </button>

      <CoreText variant="h2">Добави служител</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>

        {/* Personal info */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Лична информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Потребителско име" value={username()}    onInput={(e) => setUsername(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Телефон"            value={phoneNumber()} onInput={(e) => setPhoneNumber(e.currentTarget.value)} type="tel" required fullWidth />
            <CoreInputField label="Имейл"              value={email()}       onInput={(e) => setEmail(e.currentTarget.value)} type="email" required fullWidth />
            <SelectField    label="Роля" value={role()} onChange={setRole} options={ROLE_OPTIONS} required />
          </div>
        </div>

        {/* Access */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Достъп</CoreText>
          <div class={styles.grid2}>
            <CoreInputField
              label="Парола"
              type={showPass() ? 'text' : 'password'}
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              required fullWidth
              suffixIcon={showPass() ? <EyeOff size={16} /> : <Eye size={16} />}
              onSuffixClick={() => setShowPass((s) => !s)}
            />
            <CoreInputField
              label="Повтори паролата"
              type={showPass() ? 'text' : 'password'}
              value={rePassword()}
              onInput={(e) => setRePassword(e.currentTarget.value)}
              required fullWidth
              error={passwordMismatch() ? 'Паролите не съвпадат' : undefined}
            />
          </div>
        </div>

        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={register.isPending} disabled={passwordMismatch()}>
            Добави служител
          </CoreButton>
        </div>
      </form>
    </div>
  )
}
```

### `src/routes/(protected)/employees/add.module.scss`

```scss
.page { @include flex-col; gap: $space-xl; max-width: 800px; }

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

.form { @include flex-col; gap: $space-xl; }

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
