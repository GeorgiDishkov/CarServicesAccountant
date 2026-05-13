import { createSignal, Show } from 'solid-js';
import { useNavigate, useLocation } from '@solidjs/router';
import { Eye, EyeOff, Cpu } from 'lucide-solid';
import clsx from 'clsx';
import { CoreButton, CoreInputField } from '@/components/ui';
import { useLoginEmployer, useLoginCompany } from '@/features/api/auth';
import { ApiError } from '@/lib/api';
import styles from './login.module.scss';

type Mode = 'technician' | 'company';

export default function LoginPage() {
  const [mode, setMode] = createSignal<Mode>('technician');
  const [email, setEmail] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [showPass, setShowPass] = createSignal(false);
  const [error, setError] = createSignal('');

  const navigate = useNavigate();
  const location = useLocation();
  const from = () => (location.state as any)?.from ?? '/';

  const loginEmployer = useLoginEmployer();
  const loginCompany = useLoginCompany();

  const isLoading = () => loginEmployer.isPending || loginCompany.isPending;

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { email: email(), password: password() };
      if (mode() === 'technician') {
        await loginEmployer.mutateAsync(payload);
      } else {
        await loginCompany.mutateAsync(payload);
      }
      navigate(from(), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Грешка при влизане');
    }
  };

  return (
    <div class={styles.page}>
      {/* ── Left hero ── */}
      <div class={styles.hero}>
        <div class={styles.heroGrid} aria-hidden />

        <div class={styles.heroContent}>
          <div class={styles.brand}>
            <div class={styles.brandIcon}><Cpu size={24} /></div>
            <span class={styles.brandName}>ACCOUNTER</span>
          </div>

          <div class={styles.statusBlock}>
            <p class={styles.statusLine}><span class={styles.statusKey}>SYS</span> Online</p>
            <p class={styles.statusLine}><span class={styles.statusKey}>DB</span>  Connected</p>
            <p class={styles.statusLine}><span class={styles.statusKey}>VER</span> 2.0.0</p>
          </div>
        </div>
      </div>

      {/* ── Right form ── */}
      <div class={styles.formPanel}>
        <div class={styles.formCard}>

          <div class={styles.modeToggle}>
            <button
              type="button"
              class={clsx(styles.modeBtn, mode() === 'technician' && styles['modeBtn--active'])}
              onClick={() => setMode('technician')}
            >
              Техник
            </button>
            <button
              type="button"
              class={clsx(styles.modeBtn, mode() === 'company' && styles['modeBtn--active'])}
              onClick={() => setMode('company')}
            >
              Компания
            </button>
          </div>

          <div>
            <h1 class={styles.title}>Добре дошли</h1>
            <p class={styles.subtitle}>
              {mode() === 'technician' ? 'Вход за техници и служители' : 'Вход за администратори'}
            </p>
          </div>

          <Show when={error()}>
            <div class={styles.errorBanner} role="alert">{error()}</div>
          </Show>

          <form onSubmit={handleSubmit} class={styles.form} noValidate>
            <CoreInputField
              label="Имейл"
              type="email"
              value={email()}
              onInput={(e) => setEmail(e.currentTarget.value)}
              placeholder="you@example.com"
              autocomplete="email"
              required
              fullWidth
            />
            <CoreInputField
              label="Парола"
              type={showPass() ? 'text' : 'password'}
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              placeholder="••••••••"
              autocomplete="current-password"
              required
              fullWidth
              suffixIcon={showPass() ? <EyeOff size={16} /> : <Eye size={16} />}
              onSuffixClick={() => setShowPass((s) => !s)}
            />
            <CoreButton type="submit" variant="primary" size="lg" loading={isLoading()} fullWidth>
              Влез
            </CoreButton>
          </form>
        </div>
      </div>
    </div>
  );
}
