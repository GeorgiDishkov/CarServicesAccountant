import { createSignal, createMemo, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { ChevronLeft } from 'lucide-solid';
import { CoreButton, CoreInputField, SelectField, CoreText } from '@/components/ui';
import { useCreateCar } from '@/features/api/car';
import { ApiError } from '@/lib/api';
import carModels from '@/data/carModels.json';
import styles from './add.module.scss';

interface CarMake {
  make: string;
  models: string[];
}

export default function AddCarPage() {
  const navigate = useNavigate();
  const createCar = useCreateCar();

  const [owner, setOwner]             = createSignal('');
  const [phoneNumber, setPhoneNumber] = createSignal('');
  const [carMark, setCarMark]         = createSignal('');
  const [carModel, setCarModel]       = createSignal('');
  const [carNumber, setCarNumber]     = createSignal('');
  const [buildDate, setBuildDate]     = createSignal('');
  const [carVIN, setCarVIN]           = createSignal('');
  const [error, setError]             = createSignal('');

  const markOptions = (carModels as CarMake[]).map((m) => ({ value: m.make, label: m.make }));

  const modelOptions = createMemo(() => {
    const found = (carModels as CarMake[]).find((m) => m.make === carMark());
    return found ? found.models.map((m) => ({ value: m, label: m })) : [];
  });

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError('');
    try {
      await createCar.mutateAsync({
        owner:       owner(),
        phoneNumber: phoneNumber(),
        carMark:     carMark(),
        carModel:    carModel(),
        carNumber:   carNumber(),
        buildDate:   buildDate(),
        carVIN:      carVIN() || undefined,
      });
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка');
    }
  };

  return (
    <div class={styles.page}>
      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} />
        <span>Назад</span>
      </button>

      <CoreText variant="h2">Добави кола</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Информация за собственика</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Собственик" value={owner()} onInput={(e) => setOwner(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Телефон" type="tel" value={phoneNumber()} onInput={(e) => setPhoneNumber(e.currentTarget.value)} required fullWidth />
          </div>
        </div>

        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Информация за превозното средство</CoreText>
          <div class={styles.grid2}>
            <SelectField
              label="Марка"
              value={carMark()}
              onChange={(v) => { setCarMark(v); setCarModel(''); }}
              options={markOptions}
              required
            />
            <SelectField
              label="Модел"
              value={carModel()}
              onChange={setCarModel}
              options={modelOptions()}
              disabled={!carMark()}
              required
            />
          </div>
          <CoreInputField
            label="Регистрационен номер"
            value={carNumber()}
            onInput={(e) => setCarNumber(e.currentTarget.value)}
            placeholder="CB 1234 AB"
            required
            fullWidth
          />
        </div>

        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Допълнителна информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Година на производство" type="date" value={buildDate()} onInput={(e) => setBuildDate(e.currentTarget.value)} fullWidth />
            <CoreInputField label="VIN номер (по избор)" value={carVIN()} onInput={(e) => setCarVIN(e.currentTarget.value)} fullWidth />
          </div>
        </div>

        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={createCar.isPending}>Добави кола</CoreButton>
        </div>
      </form>
    </div>
  );
}
