import { splitProps, createUniqueId, Show, type JSX, type Component } from 'solid-js';
import clsx from 'clsx';
import styles from './CoreInputField.module.scss';

interface CoreInputFieldProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  prefixIcon?: JSX.Element;
  suffixIcon?: JSX.Element;
  onSuffixClick?: () => void;
  fullWidth?: boolean;
}

export const CoreInputField: Component<CoreInputFieldProps> = (props) => {
  const [local, rest] = splitProps(props, [
    'label', 'hint', 'error', 'size', 'prefixIcon', 'suffixIcon',
    'onSuffixClick', 'fullWidth', 'class', 'id',
  ]);

  const generatedId = createUniqueId();
  const id = () => local.id ?? generatedId;
  const size = () => local.size ?? 'md';

  return (
    <div
      class={clsx(
        styles.field,
        local.error && styles['field--error'],
        local.fullWidth && styles['field--full'],
      )}
    >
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
          aria-describedby={
            local.error ? `${id()}-error` : local.hint ? `${id()}-hint` : undefined
          }
          class={clsx(
            styles.input,
            styles[`input--${size()}`],
            local.prefixIcon && styles['input--has-prefix'],
            local.suffixIcon && styles['input--has-suffix'],
            local.error && styles['input--error'],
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
  );
};
