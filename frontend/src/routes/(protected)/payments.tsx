import { Show, For } from 'solid-js';
import { CreditCard, CheckCircle } from 'lucide-solid';
import clsx from 'clsx';
import { CoreButton, CoreText } from '@/components/ui';
import { useRepairs, useFinishRepair } from '@/features/api/repair';
import styles from './payments.module.scss';

export default function PaymentsPage() {
  const repairs = useRepairs(() => ({ limit: 100 }));
  const finishRepair = useFinishRepair();

  const all     = () => repairs.data?.data?.repairs ?? [];
  const pending = () => all().filter((r) => r.finished && !r.paid);
  const paid    = () => all().filter((r) => r.paid);

  return (
    <Show
      when={!repairs.isLoading}
      fallback={<div class={styles.loading}><div class="spinner spinner--lg" /></div>}
    >
      <div class={styles.page}>
        <div class={styles.header}>
          <CoreText variant="h2">Плащания</CoreText>
        </div>

        <div class={styles.summaryGrid}>
          <SummaryCard label="Чакат плащане" value={pending().length} variant="warning" Icon={CreditCard} />
          <SummaryCard label="Платени"       value={paid().length}    variant="success" Icon={CheckCircle} />
        </div>

        <Show
          when={pending().length > 0}
          fallback={
            <div class="empty-state">
              <div class="empty-state__icon"><CheckCircle size={28} /></div>
              <p class="empty-state__title">Всички плащания са наредени</p>
            </div>
          }
        >
          <div class={styles.section}>
            <CoreText variant="label" color="muted" as="p">Чакат плащане</CoreText>
            <div class={styles.list}>
              <For each={pending()}>
                {(r) => (
                  <div class={styles.paymentCard}>
                    <div class={styles.paymentInfo}>
                      <CoreText variant="body">{r.service?.[0]}</CoreText>
                      <CoreText variant="body-sm" color="muted">{r.service?.slice(1).join(', ')}</CoreText>
                    </div>
                    <div class={styles.paymentMeta}>
                      <CoreText variant="body" color="accent">{r.priceForLabor?.toFixed(2)} лв.</CoreText>
                      <CoreButton
                        size="sm"
                        variant="primary"
                        loading={finishRepair.isPending}
                        onClick={() => finishRepair.mutate({
                          repairID: r.id,
                          paid:     true,
                          finished: true,
                          endDate:  r.endDate ?? new Date().toISOString(),
                        })}
                      >
                        Маркирай като платено
                      </CoreButton>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </Show>
  );
}

function SummaryCard(props: {
  label: string;
  value: number;
  variant: 'success' | 'warning';
  Icon: (p: { size?: number }) => any;
}) {
  return (
    <div class={styles.summaryCard}>
      <div class={clsx(styles.summaryIcon, styles[`summaryIcon--${props.variant}`])}>
        <props.Icon size={20} />
      </div>
      <div>
        <p class={styles.summaryLabel}>{props.label}</p>
        <p class={styles.summaryValue}>{props.value}</p>
      </div>
    </div>
  );
}
