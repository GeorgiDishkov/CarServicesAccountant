import { For, Show } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import {
  LayoutDashboard, PlusCircle, Car, Wrench, CreditCard,
  BarChart2, Users, UserPlus, Cpu,
} from 'lucide-solid';
import clsx from 'clsx';
import { auth } from '@/stores/auth';
import styles from './Sidebar.module.scss';

interface NavItem {
  to: string;
  label: string;
  Icon: (props: { size?: number }) => any;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard',     label: 'Табло',            Icon: LayoutDashboard },
  { to: '/cars/add',      label: 'Добави кола',      Icon: PlusCircle },
  { to: '/',              label: 'Всички коли',      Icon: Car,            exact: true },
  { to: '/repairs',       label: 'Поправки',         Icon: Wrench },
  { to: '/payments',      label: 'Плащания',         Icon: CreditCard },
  { to: '/reports',       label: 'Отчети',           Icon: BarChart2 },
  { to: '/employees',     label: 'Служители',        Icon: Users },
  { to: '/employees/add', label: 'Добави служител',  Icon: UserPlus },
];

export function Sidebar() {
  const location = useLocation();

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  return (
    <aside class={styles.sidebar}>
      {/* Brand */}
      <div class={styles.brand}>
        <div class={styles.brandLogo}><Cpu size={18} /></div>
        <div class={styles.brandText}>
          <span class={styles.brandName}>ACCOUNTER</span>
          <span class={styles.brandTag}>v2.0</span>
        </div>
      </div>

      {/* Nav */}
      <nav class={styles.nav}>
        <For each={NAV_ITEMS}>
          {(item) => {
            const active = () => isActive(item.to, item.exact);
            return (
              <A
                href={item.to}
                end={item.exact}
                class={clsx(styles.item, active() && styles['item--active'])}
              >
                <Show when={active()}><span class={styles.activeBar} /></Show>
                <span class={styles.itemIcon}><item.Icon size={18} /></span>
                <span class={styles.itemLabel}>{item.label}</span>
              </A>
            );
          }}
        </For>
      </nav>

      {/* Footer / user */}
      <div class={styles.footer}>
        <div class={styles.avatar}>{auth.user?.username?.[0] ?? '?'}</div>
        <div class={styles.userInfo}>
          <p class={styles.userName}>{auth.user?.username ?? 'Гост'}</p>
          <p class={styles.userRole}>{auth.user?.role ?? '—'}</p>
        </div>
      </div>
    </aside>
  );
}
