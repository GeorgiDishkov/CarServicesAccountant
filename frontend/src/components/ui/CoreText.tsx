import { Dynamic } from 'solid-js/web';
import { splitProps, type JSX, type ParentComponent } from 'solid-js';
import clsx from 'clsx';
import styles from './CoreText.module.scss';

type Variant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'body-sm' | 'label' | 'caption' | 'value' | 'mono';
type Color = 'primary' | 'secondary' | 'muted' | 'accent' | 'accent-soft' | 'success' | 'warning' | 'error';

interface CoreTextProps {
  variant?: Variant;
  color?: Color;
  as?: string;
  truncate?: boolean;
  uppercase?: boolean;
  class?: string;
  children?: JSX.Element;
}

const defaultTags: Record<Variant, string> = {
  h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4',
  body: 'p', 'body-sm': 'p',
  label: 'span', caption: 'span', value: 'span', mono: 'code',
};

export const CoreText: ParentComponent<CoreTextProps> = (props) => {
  const [local] = splitProps(props, ['variant', 'color', 'as', 'truncate', 'uppercase', 'class', 'children']);
  const variant = () => local.variant ?? 'body';
  const color = () => local.color ?? 'primary';
  const tag = () => local.as ?? defaultTags[variant()];

  return (
    <Dynamic
      component={tag()}
      class={clsx(
        styles.text,
        styles[`text--${variant()}`],
        styles[`color--${color()}`],
        local.truncate && styles['text--truncate'],
        local.uppercase && styles['text--uppercase'],
        local.class,
      )}
    >
      {local.children}
    </Dynamic>
  );
};
