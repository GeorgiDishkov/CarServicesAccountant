# Prompt: Login Page (Solid + SCSS Module)

> **Status**
> - [x] Implemented
> - [ ] Visually tested (both modes, error, loading)

---

## Context

See [_context.md](./_context.md). Auth API (05), UI components (09, 10) must be done first.

---

## Task

Build the login page. Split two-panel layout — decorative hero left, form right. Two modes: technician (employer) and company.

---

## Implementation Steps

- [x] **1.** Create `src/routes/login.tsx`
- [x] **2.** Signals for `mode` (`'technician' | 'company'`), `email`, `password`, `showPass`, `error`
- [x] **3.** Wire `useLoginEmployer()` and `useLoginCompany()` mutations
- [x] **4.** Submit handler: pick the right mutation by mode, catch `ApiError`, navigate to `from` or `/`
- [x] **5.** Build the split layout: left hero panel + right form panel
- [x] **6.** Hero panel: dot-grid background, brand block, terminal-style status block (SYS / DB / VER lines)
- [x] **7.** Mode toggle: two pill buttons with active state styling
- [x] **8.** Login form: email + password (with eye-toggle suffix icon) + submit CoreButton
- [x] **9.** Error banner (red, only shown when `error()` is set)
- [x] **10.** Create `src/routes/login.module.scss` with the exact styles from the design (hero, dot grid, status block, mode toggle, form panel)

---

## Verification

- [x] At `/login`, the page renders — verified: dev server returns 200 + HTML contains ACCOUNTER / Добре дошли / Техник / Компания
- [ ] On mobile (`<768px`), hero is hidden, form takes full width _(requires browser resize)_ — code-verified via `@include respond-to('md') { display: none; }` on `.hero`
- [ ] Dot grid background visible in hero _(requires browser)_ — code-verified: `.heroGrid` has the `radial-gradient` background-image
- [x] Mode toggle switches between "Техник" / "Компания" — only one active at a time — code-verified: `mode` signal + `mode() === 'technician'` toggle class
- [x] Subtitle text changes based on mode — code-verified: ternary based on `mode()`
- [ ] Submitting with wrong credentials shows the red error banner _(requires live DB)_ — code-verified: `setError` on `ApiError` catch
- [ ] Submitting with right credentials navigates to `/` _(requires live DB)_
- [x] Eye toggle on password field flips between hidden/visible — code-verified: `showPass` signal + `type={showPass() ? 'text' : 'password'}`
- [x] Loading state on the submit button — code-verified: `loading={isLoading()}` where `isLoading = () => loginEmployer.isPending || loginCompany.isPending`

---

## File: `src/routes/login.tsx`

```tsx
import { createSignal, Show } from 'solid-js'
import { useNavigate, useLocation } from '@solidjs/router'
import { Eye, EyeOff, Cpu } from 'lucide-solid'
import { CoreButton, CoreInputField } from '@/components/ui'
import { useLoginEmployer, useLoginCompany } from '@/features/api/auth'
import { ApiError } from '@/lib/api'
import clsx from 'clsx'
import styles from './login.module.scss'

type Mode = 'technician' | 'company'

export default function LoginPage() {
  const [mode,     setMode]     = createSignal<Mode>('technician')
  const [email,    setEmail]    = createSignal('')
  const [password, setPassword] = createSignal('')
  const [showPass, setShowPass] = createSignal(false)
  const [error,    setError]    = createSignal('')

  const navigate = useNavigate()
  const location = useLocation()
  const from = () => (location.state as any)?.from ?? '/'

  const loginEmployer = useLoginEmployer()
  const loginCompany  = useLoginCompany()

  const isLoading = () => loginEmployer.isPending || loginCompany.isPending

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault()
    setError('')
    try {
      const payload = { email: email(), password: password() }
      if (mode() === 'technician') await loginEmployer.mutateAsync(payload)
      else                          await loginCompany.mutateAsync(payload)
      navigate(from(), { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка при влизане')
    }
  }

  return (
    <div class={styles.page}>
      {/* ── Left hero ── */}
      <div class={styles.hero}>
        <div class={styles.heroGrid} aria-hidden />

        <div class={styles.heroContent}>
          <div class={styles.brand}>
            <div class={styles.brandIcon}><Cpu size={24} /></div>
            <span class={styles.brandName}>ACCOUNTER</span>
          </div>

          <div class={styles.statusBlock}>
            <p class={styles.statusLine}><span class={styles.statusKey}>SYS</span> Online</p>
            <p class={styles.statusLine}><span class={styles.statusKey}>DB</span>  Connected</p>
            <p class={styles.statusLine}><span class={styles.statusKey}>VER</span> 2.0.0</p>
          </div>
        </div>
      </div>

      {/* ── Right form ── */}
      <div class={styles.formPanel}>
        <div class={styles.formCard}>

          <div class={styles.modeToggle}>
            <button
              type="button"
              class={clsx(styles.modeBtn, mode() === 'technician' && styles['modeBtn--active'])}
              onClick={() => setMode('technician')}
            >Техник</button>
            <button
              type="button"
              class={clsx(styles.modeBtn, mode() === 'company' && styles['modeBtn--active'])}
              onClick={() => setMode('company')}
            >Компания</button>
          </div>

          <div>
            <h1 class={styles.title}>Добре дошли</h1>
            <p class={styles.subtitle}>
              {mode() === 'technician' ? 'Вход за техници и служители' : 'Вход за администратори'}
            </p>
          </div>

          <Show when={error()}>
            <div class={styles.errorBanner} role="alert">{error()}</div>
          </Show>

          <form onSubmit={handleSubmit} class={styles.form} noValidate>
            <CoreInputField
              label="Имейл"
              type="email"
              value={email()}
              onInput={(e) => setEmail(e.currentTarget.value)}
              placeholder="you@example.com"
              autocomplete="email"
              required
              fullWidth
            />
            <CoreInputField
              label="Парола"
              type={showPass() ? 'text' : 'password'}
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              placeholder="••••••••"
              autocomplete="current-password"
              required
              fullWidth
              suffixIcon={showPass() ? <EyeOff size={16} /> : <Eye size={16} />}
              onSuffixClick={() => setShowPass((s) => !s)}
            />
            <CoreButton type="submit" variant="primary" size="lg" loading={isLoading()} fullWidth>
              Влез
            </CoreButton>
          </form>
        </div>
      </div>
    </div>
  )
}
```

---

## File: `src/routes/login.module.scss`

```scss
.page {
  display: flex;
  min-height: 100vh;
  background: $color-bg-primary;
}

// ── Left hero ───────────────────────────────────
.hero {
  flex: 1;
  position: relative;
  background: $color-bg-secondary;
  border-right: 1px solid $color-border-subtle;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;

  @include respond-to('md') { display: none; }
}

.heroGrid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(0, 209, 255, 0.08) 1px, transparent 1px);
  background-size: 28px 28px;
}

.heroContent {
  position: relative;
  z-index: 1;
  padding: $space-2xl;
  @include flex-col;
  gap: $space-2xl;
}

.brand { @include flex-start; gap: $space-md; }

.brandIcon {
  @include flex-center;
  width: 48px; height: 48px;
  border-radius: $radius-lg;
  background: rgba(0, 209, 255, 0.12);
  border: 1px solid rgba(0, 209, 255, 0.30);
  color: $color-accent-primary;
}

.brandName {
  font-size: $font-size-xl;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  letter-spacing: $letter-spacing-tight;
}

.statusBlock {
  font-family: $font-mono;
  font-size: $font-size-sm;
  @include flex-col;
  gap: $space-xs;
  color: $color-text-muted;
  background: rgba(0, 209, 255, 0.04);
  border: 1px solid $color-border-subtle;
  border-radius: $radius-md;
  padding: $space-md;
}

.statusLine { display: flex; gap: $space-md; }
.statusKey  { color: $color-accent-primary; font-weight: $font-weight-medium; min-width: 32px; }

// ── Right form ──────────────────────────────────
.formPanel {
  width: 480px;
  @include flex-center;
  padding: $space-2xl;

  @include respond-to('md') { width: 100%; padding: $space-lg; }
}

.formCard {
  width: 100%;
  max-width: 400px;
  @include flex-col;
  gap: $space-lg;
}

.modeToggle {
  display: flex;
  background: $color-bg-card;
  border: 1px solid $color-border-subtle;
  border-radius: $radius-md;
  padding: 3px;
  gap: 3px;
}

.modeBtn {
  flex: 1;
  padding: $space-sm;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  color: $color-text-muted;
  background: none;
  border: 1px solid transparent;
  border-radius: $radius-sm;
  cursor: pointer;
  transition: $transition-fast;

  &--active {
    background: rgba(0, 209, 255, 0.10);
    border-color: rgba(0, 209, 255, 0.25);
    color: $color-accent-primary;
  }

  &:hover:not(.modeBtn--active) { color: $color-text-secondary; }
}

.title {
  font-size: $font-size-2xl;
  font-weight: $font-weight-bold;
  color: $color-text-primary;
  letter-spacing: $letter-spacing-tight;
}

.subtitle {
  font-size: $font-size-sm;
  color: $color-text-muted;
  margin-top: $space-xs;
}

.form { @include flex-col; gap: $space-md; }

.errorBanner {
  background: rgba(255, 77, 79, 0.10);
  border: 1px solid rgba(255, 77, 79, 0.35);
  border-radius: $radius-md;
  padding: $space-sm $space-md;
  font-size: $font-size-sm;
  color: $color-error;
}
```
