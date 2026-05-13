import { createSignal, createMemo, Show, For, onMount, onCleanup, createUniqueId, type Component } from 'solid-js';
import { ChevronDown, X } from 'lucide-solid';
import clsx from 'clsx';
import styles from './SelectField.module.scss';

interface Option {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export const SelectField: Component<SelectFieldProps> = (props) => {
  const [open, setOpen] = createSignal(false);
  const [search, setSearch] = createSignal('');
  const id = createUniqueId();
  let containerRef: HTMLDivElement | undefined;

  const filtered = createMemo(() =>
    props.options.filter((o) => o.label.toLowerCase().includes(search().toLowerCase()))
  );
  const selected = createMemo(() => props.options.find((o) => o.value === props.value));

  onMount(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef && !containerRef.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    onCleanup(() => document.removeEventListener('mousedown', handler));
  });

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setSearch('');
    }
  };

  const handleSelect = (val: string) => {
    props.onChange(val);
    setOpen(false);
    setSearch('');
  };

  const handleClear = (e: MouseEvent) => {
    e.stopPropagation();
    props.onChange('');
  };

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
          open() && styles['trigger--open'],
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
  );
};
