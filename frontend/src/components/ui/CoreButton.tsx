import { splitProps, Show, type JSX, type ParentComponent } from 'solid-js';
import clsx from 'clsx';
import styles from './CoreButton.module.scss';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'solid';
type Size = 'sm' | 'md' | 'lg';

interface CoreButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: JSX.Element;
  rightIcon?: JSX.Element;
}

export const CoreButton: ParentComponent<CoreButtonProps> = (props) => {
  const [local, rest] = splitProps(props, [
    'variant', 'size', 'loading', 'fullWidth', 'leftIcon', 'rightIcon',
    'class', 'children', 'disabled',
  ]);

  const variant = () => local.variant ?? 'primary';
  const size = () => local.size ?? 'md';

  return (
    <button
      {...rest}
      disabled={local.disabled || local.loading}
      aria-disabled={local.disabled || local.loading}
      class={clsx(
        styles.btn,
        styles[`btn--${variant()}`],
        styles[`btn--${size()}`],
        local.loading && styles['btn--loading'],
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
  );
};
