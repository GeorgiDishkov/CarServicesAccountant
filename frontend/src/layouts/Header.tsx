import { Show } from 'solid-js';
import { A, useLocation, useNavigate } from '@solidjs/router';
import { Menu, ChevronLeft, Bell, Plus, Search } from 'lucide-solid';
import { CoreButton } from '@/components/ui';
import { auth } from '@/stores/auth';
import styles from './Header.module.scss';

const BREADCRUMBS: Record<string, string> = {
  '/':              'Всички коли',
  '/dashboard':     'Табло',
  '/cars/add':      'Добави кола',
  '/repairs':       'Поправки',
  '/repairs/add':   'Нова поправка',
  '/payments':      'Плащания',
  '/reports':       'Отчети',
  '/employees':     'Служители',
  '/employees/add': 'Добави служител',
};

export function Header(props: { onMenuClick?: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();

  const breadcrumb = () => BREADCRUMBS[location.pathname] ?? 'Страница';
  const canGoBack = () => location.pathname !== '/';

  return (
    <header class={styles.header}>
      <div class={styles.left}>
        <button class={styles.iconBtn} onClick={props.onMenuClick} aria-label="Меню">
          <Menu size={18} />
        </button>

        <Show when={canGoBack()}>
          <button class={styles.iconBtn} onClick={() => navigate(-1)} aria-label="Назад">
            <ChevronLeft size={18} />
          </button>
        </Show>

        <span class={styles.title}>{breadcrumb()}</span>
      </div>

      <div class={styles.center}>
        <Search size={14} class={styles.searchIcon} />
        <input type="search" class={styles.searchInput} placeholder="Търси..." />
      </div>

      <div class={styles.right}>
        <A href="/repairs/add">
          <CoreButton variant="primary" size="sm" leftIcon={<Plus size={13} />}>
            Нова поправка
          </CoreButton>
        </A>

        <button class={styles.iconBtn} aria-label="Уведомления">
          <Bell size={18} />
        </button>

        <div class={styles.avatar}>{auth.user?.username?.[0] ?? '?'}</div>
      </div>
    </header>
  );
}
