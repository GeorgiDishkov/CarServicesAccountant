import { onMount, onCleanup } from 'solid-js';
import { api } from '@/lib/api';
import { setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth';
import type { RawAuthResponse } from '@/types';

const FOURTEEN_MIN = 14 * 60 * 1000;

async function renew(): Promise<void> {
  try {
    const res = await api.get<{ data: RawAuthResponse } | RawAuthResponse>('auth/protection');
    const payload = (res as any).data ?? res;
    setCredentials(toAuthResponse(payload as RawAuthResponse));
  } catch {
    clearCredentials();
  }
}

/**
 * Mounted at the root in `app.tsx`. On first mount checks the cookie via
 * `/auth/protection`, then renews every 14 minutes. Either hydrates the
 * auth store with fresh user data or marks the session as cleared.
 */
export function TokenRenewer() {
  let intervalId: ReturnType<typeof setInterval> | undefined;

  onMount(() => {
    void renew();
    intervalId = setInterval(() => void renew(), FOURTEEN_MIN);
  });

  onCleanup(() => {
    if (intervalId !== undefined) clearInterval(intervalId);
  });

  return null;
}
