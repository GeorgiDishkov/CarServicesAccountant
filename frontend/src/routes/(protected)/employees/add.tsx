import { createSignal, createMemo, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { ChevronLeft, Eye, EyeOff } from 'lucide-solid';
import { CoreButton, CoreInputField, SelectField, CoreText } from '@/components/ui';
import { useRegisterEmployer } from '@/features/api/auth';
import { selectCompanyId } from '@/stores/auth';
import { ApiError } from '@/lib/api';
import styles from './add.module.scss';

const ROLE_OPTIONS = [
  { value: 'employee', label: 'Служител' },
  { value: 'manager',  label: 'Мениджър' },
  { value: 'admin',    label: 'Администратор' },
];

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const register = useRegisterEmployer();

  const [username, setUsername]       = createSignal('');
  const [phoneNumber, setPhoneNumber] = createSignal('');
  const [email, setEmail]             = createSignal('');
  const [role, setRole]               = createSignal('employee');
  const [password, setPassword]       = createSignal('');
  const [rePassword, setRePassword]   = createSignal('');
  const [showPass, setShowPass]       = createSignal(false);
  const [error, setError]             = createSignal('');

  const passwordMismatch = createMemo(() => !!rePassword() && password() !== rePassword());

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError('');
    if (passwordMismatch()) return;

    try {
      await register.mutateAsync({
        username:    username(),
        phoneNumber: phoneNumber(),
        email:       email(),
        role:        role(),
        password:    password(),
        rePassword:  rePassword(),
        companyID:   selectCompanyId() ?? '',
      });
      navigate('/employees');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка');
    }
  };

  return (
    <div class={styles.page}>
      <button class={styles.back} onClick={() => navigate(-1)}>
        <ChevronLeft size={18} /><span>Назад</span>
      </button>

      <CoreText variant="h2">Добави служител</CoreText>

      <Show when={error()}>
        <div class={styles.errorBanner} role="alert">{error()}</div>
      </Show>

      <form onSubmit={handleSubmit} class={styles.form} noValidate>
        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Лична информация</CoreText>
          <div class={styles.grid2}>
            <CoreInputField label="Потребителско име" value={username()}    onInput={(e) => setUsername(e.currentTarget.value)} required fullWidth />
            <CoreInputField label="Телефон"            value={phoneNumber()} onInput={(e) => setPhoneNumber(e.currentTarget.value)} type="tel" required fullWidth />
            <CoreInputField label="Имейл"              value={email()}       onInput={(e) => setEmail(e.currentTarget.value)} type="email" required fullWidth />
            <SelectField    label="Роля" value={role()} onChange={setRole} options={ROLE_OPTIONS} required />
          </div>
        </div>

        <div class={styles.section}>
          <CoreText variant="label" color="muted" as="p">Достъп</CoreText>
          <div class={styles.grid2}>
            <CoreInputField
              label="Парола"
              type={showPass() ? 'text' : 'password'}
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              required
              fullWidth
              suffixIcon={showPass() ? <EyeOff size={16} /> : <Eye size={16} />}
              onSuffixClick={() => setShowPass((s) => !s)}
            />
            <CoreInputField
              label="Повтори паролата"
              type={showPass() ? 'text' : 'password'}
              value={rePassword()}
              onInput={(e) => setRePassword(e.currentTarget.value)}
              required
              fullWidth
              error={passwordMismatch() ? 'Паролите не съвпадат' : undefined}
            />
          </div>
        </div>

        <div class={styles.actions}>
          <CoreButton type="button" variant="secondary" onClick={() => navigate(-1)}>Отказ</CoreButton>
          <CoreButton type="submit" variant="primary" loading={register.isPending} disabled={passwordMismatch()}>
            Добави служител
          </CoreButton>
        </div>
      </form>
    </div>
  );
}
