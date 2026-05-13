# Prompt: CoreInputField + CoreText + SelectField (Solid + SCSS Modules)

> **Status**
> - [x] Implemented
> - [ ] Visually tested in StyleGuide

---

## Context

See [_context.md](./_context.md). Foundation (00) must be done first.

---

## Task

Build the three remaining UI primitives.

---

## Implementation Steps

### CoreInputField

- [x] **1.** Create `CoreInputField.tsx` with label/hint/error/size/prefixIcon/suffixIcon/onSuffixClick/fullWidth props
- [x] **2.** Use `createUniqueId()` for the `<input>` id (so the label `for=` works)
- [x] **3.** Set `aria-invalid` and `aria-describedby` based on error/hint state
- [x] **4.** Create `CoreInputField.module.scss` — `.field`, `.label`, `.input` (with size variants), `.prefix`, `.suffix`, `.hint`, `.error`
- [x] **5.** Implement focus state with 3px cyan ring (`box-shadow: 0 0 0 3px rgba(0, 209, 255, 0.18)`)
- [x] **6.** Implement error state with red border + 3px red ring on focus

### CoreText

- [x] **7.** Create `CoreText.tsx` — polymorphic via `Dynamic` from `solid-js/web`
- [x] **8.** Default-tag mapping for each variant (h1→h1, body→p, label→span, etc.)
- [x] **9.** Create `CoreText.module.scss` — all 10 variant classes + all 8 color classes + truncate/uppercase modifiers

### SelectField

- [x] **10.** Create `SelectField.tsx` with `createSignal` for `open`/`search`
- [x] **11.** Use `createMemo` for filtered options + selected option
- [x] **12.** Wire `onMount`/`onCleanup` for outside-click handler (`document.addEventListener('mousedown', ...)`)
- [x] **13.** Handle Escape key to close
- [x] **14.** Add clear (X) button that appears only when a value is selected
- [x] **15.** Animate chevron rotation when open
- [x] **16.** Search input autofocuses when opened
- [x] **17.** Create `SelectField.module.scss` with `.trigger`, `.dropdown`, `.options`, `.option--selected`, `.empty`
- [x] **18.** Empty/no-results text in Bulgarian (`"Няма резултати"`); placeholder defaults to `"Избери..."`

---

## Verification

- [x] All three primitives are exported from `src/components/ui/index.ts` — code-verified: barrel exports `CoreButton`, `CoreInputField`, `CoreText`, `SelectField`
- [ ] CoreInputField focus shows the cyan ring _(requires browser)_ — code-verified: `.input:focus { box-shadow: 0 0 0 3px rgba(0, 209, 255, 0.18), $shadow-inset; }`
- [x] CoreInputField with `error` prop shows red border + `[role="alert"]` message — code-verified: error class applied + `<span role="alert">`
- [x] CoreInputField `prefixIcon` correctly indents the input by 40px — code-verified: `.input--has-prefix { padding-left: 40px; }`
- [x] CoreInputField `suffixIcon` with `onSuffixClick` makes the icon clickable — code-verified: login + add-employee pages successfully wire the eye toggle via `onSuffixClick`
- [x] CoreText renders the right HTML tag per variant — code-verified: `Dynamic component={defaultTags[variant()]}` with mapping `h1→h1, h2→h2, body→p, label→span` etc.
- [x] SelectField filters in real time as you type — code-verified: `createMemo` filters `props.options` by `search()` on each input event
- [x] SelectField closes on Escape, on outside click, and on selection — code-verified: `handleKeyDown(Escape)` + `document.addEventListener('mousedown')` outside click + `handleSelect` closes
- [x] SelectField shows the X clear button only when a value is set — code-verified: `<Show when={props.value && !props.disabled}>`

---

## 1. CoreInputField

### `src/components/ui/CoreInputField.tsx`

```tsx
import { splitProps, createUniqueId, Show, type JSX, type Component } from 'solid-js'
import clsx from 'clsx'
import styles from './CoreInputField.module.scss'

interface CoreInputFieldProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label?:         string
  hint?:          string
  error?:         string
  size?:          'sm' | 'md' | 'lg'
  prefixIcon?:    JSX.Element
  suffixIcon?:    JSX.Element
  onSuffixClick?: () => void
  fullWidth?:     boolean
}

export const CoreInputField: Component<CoreInputFieldProps> = (props) => {
  const [local, rest] = splitProps(props, [
    'label', 'hint', 'error', 'size', 'prefixIcon', 'suffixIcon',
    'onSuffixClick', 'fullWidth', 'class', 'id',
  ])

  const generatedId = createUniqueId()
  const id   = () => local.id ?? generatedId
  const size = () => local.size ?? 'md'

  return (
    <div class={clsx(
      styles.field,
      local.error     && styles['field--error'],
      local.fullWidth && styles['field--full'],
    )}>
      <Show when={local.label}>
        <label for={id()} class={styles.label}>{local.label}</label>
      </Show>

      <div class={styles.inputWrap}>
        <Show when={local.prefixIcon}>
          <span class={styles.prefix} aria-hidden>{local.prefixIcon}</span>
        </Show>

        <input
          {...rest}
          id={id()}
          aria-invalid={!!local.error}
          aria-describedby={local.error ? `${id()}-error` : local.hint ? `${id()}-hint` : undefined}
          class={clsx(
            styles.input,
            styles[`input--${size()}`],
            local.prefixIcon && styles['input--has-prefix'],
            local.suffixIcon && styles['input--has-suffix'],
            local.error      && styles['input--error'],
            local.class,
          )}
        />

        <Show when={local.suffixIcon}>
          <span
            class={styles.suffix}
            role={local.onSuffixClick ? 'button' : undefined}
            onClick={local.onSuffixClick}
          >
            {local.suffixIcon}
          </span>
        </Show>
      </div>

      <Show when={local.hint && !local.error}>
        <span id={`${id()}-hint`} class={styles.hint}>{local.hint}</span>
      </Show>
      <Show when={local.error}>
        <span id={`${id()}-error`} role="alert" class={styles.error}>{local.error}</span>
      </Show>
    </div>
  )
}
```

### `src/components/ui/CoreInputField.module.scss`

```scss
.field {
  display: flex;
  flex-direction: column;
  gap: $space-xs;

  &--full { width: 100%; }

  &--error {
    .input { border-color: rgba(255, 77, 79, 0.60) !important; background-color: rgba(255, 77, 79, 0.05) !important; }
    .label { color: $color-error; }
  }
}

.label {
  @include text-label;
}

.inputWrap {
  position: relative;
}

.input {
  width: 100%;
  background-color: $color-bg-secondary;
  border: 1px solid $color-border-base;
  border-radius: $radius-md;
  color: $color-text-primary;
  font-family: $font-sans;
  font-size: $font-size-base;
  padding: 10px $space-md;
  transition: $transition-fast;
  outline: none;
  box-shadow: $shadow-inset;
  appearance: none;

  &::placeholder { color: $color-text-muted; }

  &:hover:not(:disabled):not(:focus) {
    border-color: rgba(255, 255, 255, 0.16);
    background-color: $color-bg-hover;
  }

  &:focus {
    border-color: $color-accent-primary;
    background-color: $color-bg-card;
    box-shadow: 0 0 0 3px rgba(0, 209, 255, 0.18), $shadow-inset;
  }

  &:disabled { opacity: 0.40; cursor: not-allowed; background-color: $color-bg-primary; }

  &--sm { padding: 7px $space-sm; font-size: $font-size-sm; border-radius: $radius-sm; }
  &--lg { padding: 13px $space-lg; font-size: $font-size-md; border-radius: $radius-lg; }

  &--has-prefix { padding-left: 40px; }
  &--has-suffix { padding-right: 40px; }
  &--error      { border-color: rgba(255, 77, 79, 0.60) !important; }
}

.prefix, .suffix {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  color: $color-text-muted;

  svg { width: 16px; height: 16px; }
}

.prefix { left: 0; pointer-events: none; }
.suffix {
  right: 0;
  cursor: pointer;
  transition: $transition-fast;
  &:hover { color: $color-text-secondary; }
}

.hint  { font-size: $font-size-xs; color: $color-text-muted; }
.error { font-size: $font-size-xs; color: $color-error; }
```

---

## 2. CoreText

### `src/components/ui/CoreText.tsx`

```tsx
import { Dynamic } from 'solid-js/web'
import { splitProps, type JSX, type ParentComponent } from 'solid-js'
import clsx from 'clsx'
import styles from './CoreText.module.scss'

type Variant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'body-sm' | 'label' | 'caption' | 'value' | 'mono'
type Color   = 'primary' | 'secondary' | 'muted' | 'accent' | 'accent-soft' | 'success' | 'warning' | 'error'

interface CoreTextProps {
  variant?:   Variant
  color?:     Color
  as?:        string
  truncate?:  boolean
  uppercase?: boolean
  class?:     string
  children?:  JSX.Element
}

const defaultTags: Record<Variant, string> = {
  h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4',
  body: 'p', 'body-sm': 'p',
  label: 'span', caption: 'span', value: 'span', mono: 'code',
}

export const CoreText: ParentComponent<CoreTextProps> = (props) => {
  const [local] = splitProps(props, ['variant', 'color', 'as', 'truncate', 'uppercase', 'class', 'children'])
  const variant = () => local.variant ?? 'body'
  const color   = () => local.color   ?? 'primary'
  const tag     = () => local.as ?? defaultTags[variant()]

  return (
    <Dynamic
      component={tag()}
      class={clsx(
        styles.text,
        styles[`text--${variant()}`],
        styles[`color--${color()}`],
        local.truncate  && styles['text--truncate'],
        local.uppercase && styles['text--uppercase'],
        local.class,
      )}
    >
      {local.children}
    </Dynamic>
  )
}
```

### `src/components/ui/CoreText.module.scss`

```scss
.text { margin: 0; }

.text--h1      { font-size: $font-size-3xl; font-weight: $font-weight-bold;     letter-spacing: $letter-spacing-tight; line-height: $line-height-tight; }
.text--h2      { font-size: $font-size-2xl; font-weight: $font-weight-semibold; letter-spacing: $letter-spacing-tight; line-height: $line-height-tight; }
.text--h3      { font-size: $font-size-xl;  font-weight: $font-weight-semibold; line-height: $line-height-tight; }
.text--h4      { font-size: $font-size-lg;  font-weight: $font-weight-semibold; }
.text--body    { font-size: $font-size-base; line-height: $line-height-relaxed; }
.text--body-sm { font-size: $font-size-sm;  line-height: $line-height-base; }
.text--label   { @include text-label; }
.text--caption { font-size: $font-size-xs; }
.text--value   { font-size: $font-size-2xl; font-weight: $font-weight-bold; letter-spacing: $letter-spacing-tight; line-height: 1; }
.text--mono    { @include mono; }

.color--primary    { color: $color-text-primary; }
.color--secondary  { color: $color-text-secondary; }
.color--muted      { color: $color-text-muted; }
.color--accent     { color: $color-accent-primary; }
.color--accent-soft{ color: $color-accent-secondary; }
.color--success    { color: $color-success; }
.color--warning    { color: $color-warning; }
.color--error      { color: $color-error; }

.text--truncate  { @include text-truncate; }
.text--uppercase { text-transform: uppercase; letter-spacing: $letter-spacing-wide; }
```

---

## 3. SelectField

### `src/components/ui/SelectField.tsx`

```tsx
import { createSignal, createMemo, Show, For, onMount, onCleanup, createUniqueId, type Component } from 'solid-js'
import { ChevronDown, X } from 'lucide-solid'
import clsx from 'clsx'
import styles from './SelectField.module.scss'

interface Option { value: string; label: string }

interface SelectFieldProps {
  label?:       string
  placeholder?: string
  value:        string
  onChange:     (v: string) => void
  options:      Option[]
  disabled?:    boolean
  required?:    boolean
  error?:       string
}

export const SelectField: Component<SelectFieldProps> = (props) => {
  const [open,   setOpen]   = createSignal(false)
  const [search, setSearch] = createSignal('')
  const id = createUniqueId()
  let containerRef: HTMLDivElement | undefined

  const filtered = createMemo(() =>
    props.options.filter((o) => o.label.toLowerCase().includes(search().toLowerCase()))
  )
  const selected = createMemo(() => props.options.find((o) => o.value === props.value))

  onMount(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef && !containerRef.contains(e.target as Node)) {
        setOpen(false); setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    onCleanup(() => document.removeEventListener('mousedown', handler))
  })

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); setSearch('') }
  }

  const handleSelect = (val: string) => {
    props.onChange(val); setOpen(false); setSearch('')
  }

  const handleClear = (e: MouseEvent) => { e.stopPropagation(); props.onChange('') }

  return (
    <div ref={containerRef} class={clsx(styles.field, props.error && styles['field--error'])}>
      <Show when={props.label}>
        <label for={id} class={styles.label}>
          {props.label}
          <Show when={props.required}><span class={styles.required}>*</span></Show>
        </label>
      </Show>

      <div
        id={id}
        role="combobox"
        tabindex={props.disabled ? -1 : 0}
        aria-expanded={open()}
        aria-haspopup="listbox"
        onClick={() => !props.disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        class={clsx(
          styles.trigger,
          open()         && styles['trigger--open'],
          props.disabled && styles['trigger--disabled'],
        )}
      >
        <span class={clsx(styles.triggerLabel, !selected() && styles['triggerLabel--placeholder'])}>
          {selected()?.label ?? props.placeholder ?? 'Избери...'}
        </span>

        <span class={styles.triggerActions}>
          <Show when={props.value && !props.disabled}>
            <span class={styles.clearBtn} onClick={handleClear} aria-label="Изчисти">
              <X size={14} />
            </span>
          </Show>
          <ChevronDown
            size={16}
            class={clsx(styles.chevron, open() && styles['chevron--open'])}
          />
        </span>
      </div>

      <Show when={open()}>
        <div role="listbox" class={styles.dropdown}>
          <div class={styles.searchWrap}>
            <input
              autofocus
              class={styles.searchInput}
              placeholder="Търси..."
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <div class={styles.options}>
            <Show
              when={filtered().length > 0}
              fallback={<div class={styles.empty}>Няма резултати</div>}
            >
              <For each={filtered()}>
                {(o) => (
                  <div
                    role="option"
                    aria-selected={o.value === props.value}
                    onClick={() => handleSelect(o.value)}
                    class={clsx(styles.option, o.value === props.value && styles['option--selected'])}
                  >
                    {o.label}
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>
      </Show>

      <Show when={props.error}>
        <span class={styles.error}>{props.error}</span>
      </Show>
    </div>
  )
}
```

### `src/components/ui/SelectField.module.scss`

```scss
.field {
  display: flex;
  flex-direction: column;
  gap: $space-xs;
  position: relative;
}

.label { @include text-label; }
.required { color: $color-error; margin-left: 2px; }

.trigger {
  @include flex-between;
  width: 100%;
  background-color: $color-bg-secondary;
  border: 1px solid $color-border-base;
  border-radius: $radius-md;
  padding: 10px $space-md;
  cursor: pointer;
  transition: $transition-fast;
  user-select: none;
  outline: none;
  box-shadow: $shadow-inset;

  &:hover:not(.trigger--disabled) {
    border-color: rgba(255, 255, 255, 0.16);
    background-color: $color-bg-hover;
  }

  &:focus {
    border-color: $color-accent-primary;
    box-shadow: 0 0 0 3px rgba(0, 209, 255, 0.18);
  }

  &--open       { border-color: $color-accent-primary; background-color: $color-bg-card; }
  &--disabled   { opacity: 0.4; cursor: not-allowed; }
}

.triggerLabel {
  font-size: $font-size-base;
  color: $color-text-primary;
  flex: 1;
  @include text-truncate;

  &--placeholder { color: $color-text-muted; }
}

.triggerActions { @include flex-start; gap: 4px; flex-shrink: 0; }

.clearBtn {
  @include flex-center;
  color: $color-text-muted;
  transition: $transition-fast;
  border-radius: $radius-sm;
  padding: 2px;
  &:hover { color: $color-text-primary; }
}

.chevron {
  color: $color-text-muted;
  transition: transform $transition-base;
  flex-shrink: 0;
  &--open { transform: rotate(180deg); }
}

.dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: $color-bg-card;
  border: 1px solid $color-border-base;
  border-radius: $radius-md;
  box-shadow: $shadow-soft;
  z-index: $z-dropdown;
  overflow: hidden;
  animation: dropdown-in 0.15s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes dropdown-in {
  from { opacity: 0; transform: translateY(-6px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.searchWrap {
  padding: $space-sm;
  border-bottom: 1px solid $color-border-subtle;
}

.searchInput {
  width: 100%;
  background: $color-bg-secondary;
  border: 1px solid $color-border-base;
  border-radius: $radius-sm;
  color: $color-text-primary;
  font-size: $font-size-sm;
  padding: 6px $space-sm;
  outline: none;

  &::placeholder { color: $color-text-muted; }
  &:focus { border-color: $color-accent-primary; }
}

.options {
  max-height: 220px;
  overflow-y: auto;
  @include custom-scrollbar;
}

.option {
  padding: 9px $space-md;
  font-size: $font-size-sm;
  color: $color-text-secondary;
  cursor: pointer;
  transition: $transition-fast;

  &:hover { background: $color-bg-hover; color: $color-text-primary; }
  &--selected { color: $color-accent-primary; background: rgba(0, 209, 255, 0.06); }
}

.empty {
  padding: $space-md;
  font-size: $font-size-sm;
  color: $color-text-muted;
  text-align: center;
}

.error { font-size: $font-size-xs; color: $color-error; }
```
