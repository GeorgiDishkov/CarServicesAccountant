import { Show, For } from 'solid-js';
import { A } from '@solidjs/router';
import { Users, Plus } from 'lucide-solid';
import clsx from 'clsx';
import { CoreButton, CoreText } from '@/components/ui';
import { useEmployers } from '@/features/api/employer';
import styles from './index.module.scss';

const ROLE_LABELS: Record<string, string> = {
  employee: 'Служител',
  manager:  'Мениджър',
  admin:    'Администратор',
  company:  'Компания',
};

export default function EmployeesPage() {
  const employers = useEmployers(() => ({}));

  const items = () => employers.data?.data?.employers ?? [];
  const total = () => employers.data?.data?.total ?? 0;

  return (
    <Show
      when={!employers.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>
        <div class={styles.header}>
          <div>
            <CoreText variant="h2">Служители</CoreText>
            <CoreText variant="body-sm" color="muted">{total()} члена</CoreText>
          </div>
          <A href="/employees/add">
            <CoreButton variant="primary" leftIcon={<Plus size={15} />}>Добави служител</CoreButton>
          </A>
        </div>

        <Show
          when={items().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><Users size={28} /></div>
              <p class="empty-state__title">Няма служители</p>
            </div>
          }
        >
          <div class={styles.grid}>
            <For each={items()}>
              {(emp) => {
                const initial = emp.username?.[0]?.toUpperCase() ?? '?';
                const role    = ROLE_LABELS[emp.role] ?? emp.role;
                const isAdmin = emp.role === 'admin' || emp.role === 'manager';

                return (
                  <div class={styles.card}>
                    <div class={styles.cardTop}>
                      <div class={styles.avatar}>{initial}</div>
                      <span class={clsx(
                        styles.badge,
                        isAdmin ? styles['badge--accent'] : styles['badge--neutral'],
                      )}>
                        {role}
                      </span>
                    </div>
                    <CoreText variant="h4" as="h3">{emp.username}</CoreText>
                    <div class={styles.contactInfo}>
                      <CoreText variant="body-sm" color="muted">{emp.email}</CoreText>
                      <Show when={emp.phoneNumber}>
                        <CoreText variant="body-sm" color="accent">{emp.phoneNumber}</CoreText>
                      </Show>
                    </div>
                  </div>
                );
              }}
            </For>
          </div>
        </Show>
      </div>
    </Show>
  );
}
