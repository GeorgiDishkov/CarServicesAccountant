import { createSignal, Show, For } from 'solid-js';
import { createStore } from 'solid-js/store';
import { useNavigate } from '@solidjs/router';
import { ChevronLeft, Plus, Trash2 } from 'lucide-solid';
import { CoreButton, CoreInputField, CoreText } from '@/components/ui';
import { useCreateRepair } from '@/features/api/repair';
import { ApiError } from '@/lib/api';
import styles from './add.module.scss';

interface PartRow {
  partName: string;
  servicePrice: string;
  clientPrice: string;
}

export default function AddRepairPage() {
  const navigate = useNavigate();
  const createRepair = useCreateRepair();

  const [carID, setCarID]           = createSignal('');
  const [worker, setWorker]         = createSignal('');
  const [labor, setLabor]           = createSignal('');
  const [note, setNote]             = createSignal('');
  const [createDate, setCreateDate] = createSignal('');
  const [endDate, setEndDate]       = createSignal('');
  const [finished, setFinished]     = createSignal(false);
  const [paid, setPaid]             = createSignal(false);
  const [error, setError]           = createSignal('');

  const [services, setServices] = createStore<string[]>(['']);
  const [parts, setParts]       = createStore<PartRow[]>([]);

  const addService = () => setServices(services.length, '');
  const removeService = (i: number) =>
    setServices((s) => s.filter((_, idx) => idx !== i));

  const addPart = () =>
    setParts(parts.length, { partName: '', servicePrice: '', clientPrice: '' });
  const removePart = (i: number) =>
    setParts((p) => p.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError('');
    try {
      await createRepair.mutateAsync({
        carID:               carID(),
        service:             services.filter(Boolean),
        parts:               parts.map((p) => ({
          partName:     p.partName,
          servicePrice: Number(p.servicePrice),
          clientPrice:  Number(p.clientPrice),
        })),
        priceForLabor:       Number(labor()),
        note:                note(),
        createDate:          createDate(),
        endDate:             endDate() || undefined,
        finished:            finished(),
        paid:                paid(),
        companyHoldRepairs:  false,
        worker:              worker(),
      });
      navigate('/repairs');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка');
    }
  };

  return (
    <div class={styles.page}>
      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} /><span>Назад</span>
      </button>

      <CoreText variant="h2">Нова поправка</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>
        {/* Basic info */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Основна информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="ID на кола" value={carID()} onInput={(e) => setCarID(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Техник" value={worker()} onInput={(e) => setWorker(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Дата на приемане" type="date" value={createDate()} onInput={(e) => setCreateDate(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Дата на завършване" type="date" value={endDate()} onInput={(e) => setEndDate(e.currentTarget.value)} fullWidth />
          </div>
        </div>

        {/* Services */}
        <div class={styles.section}>
          <div class={styles.sectionHeader}>
            <CoreText variant="label" color="muted" as="p">Услуги</CoreText>
            <CoreButton type="button" variant="ghost" size="sm" leftIcon={<Plus size={13} />} onClick={addService}>
              Добави услуга
            </CoreButton>
          </div>
          <For each={services}>
            {(s, i) => (
              <div class={styles.serviceRow}>
                <CoreInputField
                  value={s}
                  onInput={(e) => setServices(i(), e.currentTarget.value)}
                  placeholder="Описание на услугата"
                  fullWidth
                />
                <Show when={services.length > 1}>
                  <CoreButton type="button" variant="ghost" size="sm" onClick={() => removeService(i())}>
                    <Trash2 size={14} />
                  </CoreButton>
                </Show>
              </div>
            )}
          </For>
        </div>

        {/* Parts */}
        <div class={styles.section}>
          <div class={styles.sectionHeader}>
            <CoreText variant="label" color="muted" as="p">Части</CoreText>
            <CoreButton type="button" variant="ghost" size="sm" leftIcon={<Plus size={13} />} onClick={addPart}>
              Добави част
            </CoreButton>
          </div>
          <For each={parts}>
            {(p, i) => (
              <div class={styles.partRow}>
                <CoreInputField value={p.partName} onInput={(e) => setParts(i(), 'partName', e.currentTarget.value)} placeholder="Наименование" fullWidth />
                <CoreInputField value={p.servicePrice} onInput={(e) => setParts(i(), 'servicePrice', e.currentTarget.value)} placeholder="Цена за нас" type="number" fullWidth />
                <CoreInputField value={p.clientPrice} onInput={(e) => setParts(i(), 'clientPrice', e.currentTarget.value)} placeholder="Цена за клиент" type="number" fullWidth />
                <CoreButton type="button" variant="ghost" size="sm" onClick={() => removePart(i())}>
                  <Trash2 size={14} />
                </CoreButton>
              </div>
            )}
          </For>
          <Show when={parts.length === 0}>
            <CoreText variant="body-sm" color="muted">Няма добавени части</CoreText>
          </Show>
        </div>

        {/* Financial + Notes */}
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Финансово и бележки</CoreText>
          <CoreInputField label="Цена за труд (лв.)" type="number" value={labor()} onInput={(e) => setLabor(e.currentTarget.value)} fullWidth />
          <textarea
            class={styles.textarea}
            placeholder="Бележки..."
            value={note()}
            onInput={(e) => setNote(e.currentTarget.value)}
            rows={3}
          />
          <div class={styles.checkboxRow}>
            <label class={styles.checkbox}>
              <input type="checkbox" checked={finished()} onChange={(e) => setFinished(e.currentTarget.checked)} />
              <span>Завършена</span>
            </label>
            <label class={styles.checkbox}>
              <input type="checkbox" checked={paid()} onChange={(e) => setPaid(e.currentTarget.checked)} />
              <span>Платена</span>
            </label>
          </div>
        </div>

        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={createRepair.isPending}>Запази поправката</CoreButton>
        </div>
      </form>
    </div>
  );
}
