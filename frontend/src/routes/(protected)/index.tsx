import { createSignal, Show, For } from 'solid-js';
import { A } from '@solidjs/router';
import { Car, Plus } from 'lucide-solid';
import { CoreButton, CoreText } from '@/components/ui';
import { useCars } from '@/features/api/car';
import styles from './index.module.scss';

export default function HomePage() {
  const [page, setPage] = createSignal(1);
  const cars = useCars(() => ({ page: page(), limit: 20 }));

  const items      = () => cars.data?.data?.items ?? [];
  const total      = () => cars.data?.data?.total ?? 0;
  const totalPages = () => cars.data?.data?.totalPages ?? 0;

  return (
    <Show
      when={!cars.isLoading}
      fallback={
        <div class={styles.loading}><div class="spinner spinner--lg" /></div>
      }
    >
      <Show
        when={!cars.isError}
        fallback={<CoreText color="error">Грешка при зареждане на колите</CoreText>}
      >
        <div class={styles.page}>
          <div class={styles.header}>
            <div>
              <CoreText variant="h2">Всички коли</CoreText>
              <CoreText variant="body-sm" color="muted">{total()} превозни средства</CoreText>
            </div>
            <A href="/cars/add">
              <CoreButton variant="primary" leftIcon={<Plus size={15} />}>
                Добави кола
              </CoreButton>
            </A>
          </div>

          <Show
            when={items().length > 0}
            fallback={
              <div class="empty-state">
                <div class="empty-state__icon"><Car size={28} /></div>
                <p class="empty-state__title">Няма регистрирани коли</p>
                <p>Добавете първата кола с бутона горе вдясно</p>
              </div>
            }
          >
            <div class={styles.grid}>
              <For each={items()}>
                {(car) => (
                  <div class={styles.card}>
                    <div class={styles.cardHeader}>
                      <div class={styles.cardIcon}><Car size={18} /></div>
                      <div>
                        <CoreText variant="h4">{car.carMark} {car.carModel}</CoreText>
                        <CoreText variant="body-sm" color="muted" as="span">{car.carNumber}</CoreText>
                      </div>
                    </div>
                    <div class={styles.cardBody}>
                      <div class={styles.row}>
                        <CoreText variant="body-sm" color="muted">Собственик</CoreText>
                        <CoreText variant="body-sm">{car.owner}</CoreText>
                      </div>
                      <div class={styles.row}>
                        <CoreText variant="body-sm" color="muted">Телефон</CoreText>
                        <CoreText variant="body-sm" color="accent">{car.phoneNumber}</CoreText>
                      </div>
                    </div>
                  </div>
                )}
              </For>
            </div>

            <Show when={totalPages() > 1}>
              <div class={styles.pagination}>
                <CoreText variant="body-sm" color="muted">
                  Страница {page()} от {totalPages()} ({total()} коли)
                </CoreText>
                <div class={styles.pageControls}>
                  <CoreButton variant="ghost" size="sm" disabled={page() <= 1} onClick={() => setPage((p) => p - 1)}>
                    Назад
                  </CoreButton>
                  <CoreButton variant="ghost" size="sm" disabled={page() >= totalPages()} onClick={() => setPage((p) => p + 1)}>
                    Напред
                  </CoreButton>
                </div>
              </div>
            </Show>
          </Show>
        </div>
      </Show>
    </Show>
  );
}
