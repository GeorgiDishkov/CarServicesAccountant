import { createSignal, Show, For } from 'solid-js';
import { A } from '@solidjs/router';
import { Wrench, CheckCircle, Plus } from 'lucide-solid';
import clsx from 'clsx';
import { CoreButton, CoreText } from '@/components/ui';
import { useRepairs } from '@/features/api/repair';
import styles from './index.module.scss';

export default function RepairsPage() {
  const [page] = createSignal(1);
  const repairs = useRepairs(() => ({ page: page(), limit: 20 }));

  const items = () => repairs.data?.data?.repairs ?? [];
  const total = () => repairs.data?.data?.total ?? 0;

  return (
    <Show
      when={!repairs.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>
        <div class={styles.header}>
          <div>
            <CoreText variant="h2">Поправки</CoreText>
            <CoreText variant="body-sm" color="muted">{total()} записа</CoreText>
          </div>
          <A href="/repairs/add">
            <CoreButton variant="primary" leftIcon={<Plus size={15} />}>Нова поправка</CoreButton>
          </A>
        </div>

        <Show
          when={items().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><Wrench size={28} /></div>
              <p class="empty-state__title">Няма поправки</p>
            </div>
          }
        >
          <div class={styles.list}>
            <For each={items()}>
              {(r) => (
                <div class={styles.card}>
                  <div class={styles.cardLeft}>
                    <div class={clsx(
                      styles.statusIcon,
                      r.finished ? styles['statusIcon--done'] : styles['statusIcon--active'],
                    )}>
                      {r.finished ? <CheckCircle size={18} /> : <Wrench size={18} />}
                    </div>
                    <div>
                      <CoreText variant="body" as="p">{r.service?.[0] ?? 'Ремонт'}</CoreText>
                      <CoreText variant="caption" color="muted" as="span">
                        {r.service?.slice(1).join(', ')}
                      </CoreText>
                    </div>
                  </div>

                  <div class={styles.cardRight}>
                    <span class={clsx(
                      styles.badge,
                      r.finished ? styles['badge--success'] : styles['badge--warning'],
                    )}>
                      {r.finished ? 'Завършен' : 'В процес'}
                    </span>
                    <CoreText variant="body-sm" color="accent">
                      {r.priceForLabor?.toFixed(2)} лв.
                    </CoreText>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </Show>
  );
}
