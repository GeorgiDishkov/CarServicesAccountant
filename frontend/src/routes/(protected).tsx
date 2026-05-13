import { Show, type ParentProps } from 'solid-js';
import { Navigate, useLocation } from '@solidjs/router';
import { selectIsAuthenticated, selectIsInitialized } from '@/stores/auth';
import { MainLayout } from '@/layouts/MainLayout';

/**
 * Layout route for everything in src/routes/(protected)/.
 * Renders nothing while the cookie is being checked (prevents flash redirect),
 * then either redirects to /login or renders the protected children inside MainLayout.
 */
export default function ProtectedLayout(props: ParentProps) {
  const location = useLocation();

  return (
    <Show when={selectIsInitialized()} fallback={null}>
      <Show
        when={selectIsAuthenticated()}
        fallback={<Navigate href="/login" state={{ from: location.pathname }} />}
      >
        <MainLayout>{props.children}</MainLayout>
      </Show>
    </Show>
  );
}
