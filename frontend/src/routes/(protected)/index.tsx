import { Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { auth } from '@/stores/auth';
import { useLogout } from '@/features/api/auth';
import { CoreButton } from '@/components/ui';
import styles from './index.module.scss';

export default function HomePlaceholder() {
  const logout = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div class={styles.page}>
      <div class={styles.card}>
        <h1 class={styles.greeting}>
          Hello, <span class={styles.username}>{auth.user?.username ?? '???'}</span>
        </h1>

        <Show when={auth.isCompany} fallback={
          <p class={styles.role}>Logged in as <strong>employer</strong> (role: {auth.user?.role})</p>
        }>
          <p class={styles.role}>Logged in as <strong>company</strong></p>
        </Show>

        <div class={styles.meta}>
          <div><span class={styles.metaKey}>company id:</span> <code>{auth.companyId}</code></div>
          <Show when={auth.cashBoxId}>
            <div><span class={styles.metaKey}>cashbox id:</span> <code>{auth.cashBoxId}</code></div>
          </Show>
        </div>

        <CoreButton variant="danger" size="md" loading={logout.isPending} onClick={handleLogout}>
          Изход
        </CoreButton>

        <p class={styles.note}>
          Phase 2 placeholder. The real Home page (car grid) ships in Phase 4.
        </p>
      </div>
    </div>
  );
}
