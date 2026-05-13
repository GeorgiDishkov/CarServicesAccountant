import { createSignal, Show, type ParentProps } from 'solid-js';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import styles from './MainLayout.module.scss';

export function MainLayout(props: ParentProps) {
  const [sidebarOpen, setSidebarOpen] = createSignal(false);

  return (
    <div class={styles.layout}>
      <Show when={sidebarOpen()}>
        <div
          class={styles.backdrop}
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      </Show>

      <Sidebar />

      <div class={styles.main}>
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main class={styles.content}>{props.children}</main>
      </div>
    </div>
  );
}
