import { For } from 'solid-js';
import { DollarSign, TrendingUp, Wrench, TrendingDown } from 'lucide-solid';
import clsx from 'clsx';
import { CoreText } from '@/components/ui';
import { useCashbox } from '@/features/api/cashbox';
import { selectCashBoxId } from '@/stores/auth';
import styles from './reports.module.scss';

const MOCK_MONTHLY = [
  { month: 'Яну', value: 4200 }, { month: 'Фев', value: 3800 },
  { month: 'Мар', value: 5100 }, { month: 'Апр', value: 4700 },
  { month: 'Май', value: 6200 }, { month: 'Юни', value: 5800 },
];

export default function ReportsPage() {
  const cashbox = useCashbox(selectCashBoxId);
  const box = () => cashbox.data?.data;

  const kpis = () => [
    { label: 'Приходи', value: box()?.totalAmount     ?? 0, Icon: DollarSign,   color: 'accent'  as const },
    { label: 'Печалба', value: box()?.profit          ?? 0, Icon: TrendingUp,   color: 'success' as const },
    { label: 'Ремонти', value: box()?.cost            ?? 0, Icon: Wrench,       color: 'warning' as const },
    { label: 'Разходи', value: box()?.additionalCosts ?? 0, Icon: TrendingDown, color: 'error'   as const },
  ];

  const maxVal = Math.max(...MOCK_MONTHLY.map((m) => m.value), 1);

  return (
    <div class={styles.page}>
      <CoreText variant="h2">Отчети</CoreText>

      <div class={styles.kpiGrid}>
        <For each={kpis()}>
          {(kpi) => (
            <div class={styles.kpiCard}>
              <div class={clsx(styles.kpiIcon, styles[`kpiIcon--${kpi.color}`])}>
                <kpi.Icon size={18} />
              </div>
              <p class={styles.kpiLabel}>{kpi.label}</p>
              <p class={styles.kpiValue}>{kpi.value.toFixed(2)} лв.</p>
            </div>
          )}
        </For>
      </div>

      <div class={styles.chartCard}>
        <CoreText variant="h4" as="h3">Месечни приходи</CoreText>
        <div class={styles.chart}>
          <For each={MOCK_MONTHLY}>
            {(m) => (
              <div class={styles.bar}>
                <div
                  class={styles.barFill}
                  style={{ height: `${(m.value / maxVal) * 100}%` }}
                />
                <span class={styles.barLabel}>{m.month}</span>
              </div>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}
