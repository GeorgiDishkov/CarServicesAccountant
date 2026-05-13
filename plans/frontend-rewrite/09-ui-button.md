# Prompt: CoreButton (Solid + SCSS Module)

> **Status**
> - [x] Implemented
> - [ ] Visually tested in StyleGuide

---

## Context

See [_context.md](./_context.md). Foundation (00) must be done first — variables and mixins auto-injected into every `.module.scss`.

---

## Task

Build the primary button primitive. 5 variants × 3 sizes + loading + icons + full-width.

---

## Implementation Steps

- [x] **1.** Create `src/components/ui/CoreButton.tsx`
- [x] **2.** Type the props: `variant` (5 options), `size` (3 options), `loading`, `fullWidth`, `leftIcon`, `rightIcon`, extends `ButtonHTMLAttributes`
- [x] **3.** Use `splitProps` to preserve reactivity on the rest spread to native `<button>`
- [x] **4.** Build the conditional class string using `clsx` + module styles
- [x] **5.** Add `<Show>` blocks for loading spinner, leftIcon, rightIcon, children
- [x] **6.** Create `src/components/ui/CoreButton.module.scss`
- [x] **7.** Implement the `.btn` base + ripple `::after` pseudo + disabled state
- [x] **8.** Implement variants by calling `@include button-variant('primary'|'secondary'|'ghost'|'danger')`
- [x] **9.** Implement `.btn--solid` (the new fifth variant — not in the mixin)
- [x] **10.** Implement `.btn--sm/md/lg`, `.btn--full-width`, `.btn--loading`
- [x] **11.** Implement spinner keyframes + `.icon` helper
- [x] **12.** Create `src/components/ui/index.ts` barrel export (exports for all four primitives)

---

## Verification

- [x] All 5 variants render correctly with the exact colors from `_variables.scss` — code-verified: 4 use `@include button-variant(...)` mixin (primary/secondary/ghost/danger) + `.btn--solid` explicit
- [x] All 3 sizes have the right padding — code-verified in SCSS: `sm: 6px $space-sm` / `md: 9px $space-md` / `lg: 13px $space-xl`
- [x] `loading` prop shows the spinner and disables clicks — code-verified: `<Show when={local.loading}>` renders `.spinner` + `pointer-events: none` on `.btn--loading`
- [x] `fullWidth` makes the button span the parent's full width — code-verified: `.btn--full-width { width: 100%; }`
- [x] `disabled` state shows 38% opacity, no hover transform — code-verified: `.btn:disabled { opacity: 0.38; transform: none !important; }`
- [x] Icons render at 15px inside the button — code-verified: `.btn svg { width: 15px; height: 15px; }`

---

## File: `src/components/ui/CoreButton.tsx`

```tsx
import { splitProps, Show, type JSX, type ParentComponent } from 'solid-js'
import clsx from 'clsx'
import styles from './CoreButton.module.scss'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'solid'
type Size    = 'sm' | 'md' | 'lg'

interface CoreButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:   Variant
  size?:      Size
  loading?:   boolean
  fullWidth?: boolean
  leftIcon?:  JSX.Element
  rightIcon?: JSX.Element
}

export const CoreButton: ParentComponent<CoreButtonProps> = (props) => {
  const [local, rest] = splitProps(props, [
    'variant', 'size', 'loading', 'fullWidth', 'leftIcon', 'rightIcon',
    'class', 'children', 'disabled',
  ])

  const variant = () => local.variant ?? 'primary'
  const size    = () => local.size    ?? 'md'

  return (
    <button
      {...rest}
      disabled={local.disabled || local.loading}
      aria-disabled={local.disabled || local.loading}
      class={clsx(
        styles.btn,
        styles[`btn--${variant()}`],
        styles[`btn--${size()}`],
        local.loading   && styles['btn--loading'],
        local.fullWidth && styles['btn--full-width'],
        local.class,
      )}
    >
      <Show when={local.loading}>
        <span class={styles.spinner} aria-hidden />
      </Show>
      <Show when={!local.loading && local.leftIcon}>
        <span class={styles.icon}>{local.leftIcon}</span>
      </Show>
      <Show when={local.children}>
        <span>{local.children}</span>
      </Show>
      <Show when={!local.loading && local.rightIcon}>
        <span class={styles.icon}>{local.rightIcon}</span>
      </Show>
    </button>
  )
}
```

---

## File: `src/components/ui/CoreButton.module.scss`

```scss
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: $space-sm;
  font-family: $font-sans;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  line-height: 1;
  letter-spacing: 0.01em;
  border-radius: $radius-md;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  transition: $transition-base;
  position: relative;
  overflow: hidden;
  border: none;
  outline: none;

  // Ripple pseudo
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at center, rgba(255, 255, 255, 0.08) 0%, transparent 70%);
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  &:active::after { opacity: 1; }

  // Disabled
  &:disabled,
  &[aria-disabled='true'] {
    opacity: 0.38;
    cursor: not-allowed;
    transform: none !important;
    box-shadow: none !important;
  }

  // Icon sizing inside button
  svg { width: 15px; height: 15px; flex-shrink: 0; }
}

// ── Variants ───────────────────────────────────
.btn--primary   { @include button-variant('primary'); }
.btn--secondary { @include button-variant('secondary'); }
.btn--ghost     { @include button-variant('ghost'); }
.btn--danger    { @include button-variant('danger'); }

.btn--solid {
  background: $color-accent-primary;
  color: $color-text-inverted;
  border: 1px solid $color-accent-primary;
  font-weight: $font-weight-semibold;

  &:hover:not(:disabled) {
    background: $color-accent-secondary;
    box-shadow: $shadow-glow;
    transform: translateY(-1px);
  }
}

// ── Sizes ──────────────────────────────────────
.btn--sm { padding: 6px  $space-sm; font-size: $font-size-xs; border-radius: $radius-sm; }
.btn--md { padding: 9px  $space-md; }
.btn--lg { padding: 13px $space-xl; font-size: $font-size-md; }

// ── Modifiers ──────────────────────────────────
.btn--full-width { width: 100%; }
.btn--loading    { pointer-events: none; }

// ── Loading spinner ────────────────────────────
.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(0, 209, 255, 0.25);
  border-top-color: $color-accent-primary;
  border-radius: $radius-full;
  animation: btn-spin 0.65s linear infinite;
  flex-shrink: 0;
}

@keyframes btn-spin { to { transform: rotate(360deg); } }

.icon { display: inline-flex; align-items: center; }
```

---

## File: `src/components/ui/index.ts`

```ts
export { CoreButton }     from './CoreButton'
export { CoreInputField } from './CoreInputField'
export { CoreText }       from './CoreText'
export { SelectField }    from './SelectField'
```

---

## Variant visual reference

| Variant | Background | Border | Text |
|---------|-----------|--------|------|
| primary | cyan 15% gradient | cyan 35% | `#00d1ff` |
| secondary | transparent | white 10% | `#94a3b8` |
| ghost | transparent | transparent | `#94a3b8` |
| danger | red 12% | red 35% | `#ff4d4f` |
| solid | `#00d1ff` solid | `#00d1ff` | `#0b1220` |
