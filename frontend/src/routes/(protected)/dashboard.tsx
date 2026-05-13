import { For } from 'solid-js';
import { A } from '@solidjs/router';
import {
  Car, Wrench, CreditCard, Users, Plus, UserPlus,
  BarChart2, ArrowRight,
} from 'lucide-solid';
import clsx from 'clsx';
import { useCars } from '@/features/api/car';
import { useRepairs } from '@/features/api/repair';
import { useEmployers } from '@/features/api/employer';
import { CoreText } from '@/components/ui';
import styles from './dashboard.module.scss';

export default function DashboardPage() {
  const cars      = useCars(() => ({ limit: 1 }));
  const repairs   = useRepairs(() => ({ limit: 100 }));
  const employers = useEmployers(() => ({ limit: 1 }));

  const totalCars       = () => cars.data?.data?.total ?? 0;
  const totalEmployees  = () => employers.data?.data?.total ?? 0;
  const allRepairs      = () => repairs.data?.data?.repairs ?? [];
  const activeRepairs   = () => allRepairs().filter((r) => !r.finished).length;
  const pendingPayments = () => allRepairs().filter((r) => r.finished && !r.paid).length;

  const statCards = () => [
    { label: 'Всички коли',   value: totalCars(),       Icon: Car,        accent: false },
    { label: 'В ремонт',      value: activeRepairs(),   Icon: Wrench,     accent: true  },
    { label: 'Чакат плащане', value: pendingPayments(), Icon: CreditCard, accent: false },
    { label: 'Служители',     value: totalEmployees(),  Icon: Users,      accent: false },
  ];

  const quickLinks = [
    { label: 'Добави кола',     to: '/cars/add',      Icon: Plus },
    { label: 'Нов ремонт',      to: '/repairs/add',   Icon: Wrench },
    { label: 'Добави служител', to: '/employees/add', Icon: UserPlus },
    { label: 'Отчети',          to: '/reports',       Icon: BarChart2 },
  ];

  return (
    <div class={styles.page}>
      <div class={styles.pageHeader}>
        <CoreText variant="h2">Табло</CoreText>
        <CoreText variant="body-sm" color="muted">Преглед на дейността</CoreText>
      </div>

      {/* Stats */}
      <div class={styles.statsGrid}>
        <For each={statCards()}>
          {(stat) => (
            <div class={clsx(styles.statCard, stat.accent && styles['statCard--accent'])}>
              <div class={styles.statIcon}><stat.Icon size={18} /></div>
              <div>
                <p class={styles.statLabel}>{stat.label}</p>
                <p class={clsx(styles.statValue, stat.accent && styles['statValue--accent'])}>
                  {stat.value}
                </p>
              </div>
            </div>
          )}
        </For>
      </div>

      <div class={styles.columns}>
        {/* Recent repairs */}
        <div class={styles.card}>
          <div class={styles.cardHeader}>
            <CoreText variant="h4">Последни ремонти</CoreText>
            <A href="/repairs" class={styles.viewAll}>
              <CoreText variant="body-sm" color="accent">Всички</CoreText>
              <ArrowRight size={14} />
            </A>
          </div>
          <For each={allRepairs().slice(0, 5)}>
            {(r) => (
              <div class={styles.activityRow}>
                <div class={clsx(
                  styles.activityDot,
                  r.finished ? styles['activityDot--success'] : styles['activityDot--warning'],
                )} />
                <div class={styles.activityInfo}>
                  <CoreText variant="body-sm">{r.service?.[0] ?? 'Ремонт'}</CoreText>
                  <CoreText variant="caption" color="muted">{r.createDate}</CoreText>
                </div>
                <CoreText variant="body-sm" color={r.finished ? 'success' : 'warning'}>
                  {r.finished ? 'Завършен' : 'В процес'}
                </CoreText>
              </div>
            )}
          </For>
        </div>

        {/* Quick links */}
        <div class={styles.card}>
          <CoreText variant="h4" as="h3">Бързи действия</CoreText>
          <div class={styles.quickLinks}>
            <For each={quickLinks}>
              {(link) => (
                <A href={link.to} class={styles.quickLink}>
                  <div class={styles.quickIcon}><link.Icon size={18} /></div>
                  <CoreText variant="body-sm">{link.label}</CoreText>
                  <ArrowRight size={14} class={styles.quickArrow} />
                </A>
              )}
            </For>
          </div>
        </div>
      </div>
    </div>
  );
}
