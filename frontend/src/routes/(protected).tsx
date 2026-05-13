import { Show, type ParentProps } from 'solid-js';
import { Navigate, useLocation } from '@solidjs/router';
import { selectIsAuthenticated, selectIsInitialized } from '@/stores/auth';

/**
 * Layout route for everything in src/routes/(protected)/.
 * Renders nothing while the cookie is being checked (prevents flash redirect),
 * then either redirects to /login or renders the protected children.
 */
export default function ProtectedLayout(props: ParentProps) {
  const location = useLocation();

  return (
    <Show when={selectIsInitialized()} fallback={null}>
      <Show
        when={selectIsAuthenticated()}
        fallback={<Navigate href="/login" state={{ from: location.pathname }} />}
      >
        {/* Phase 2: just render children. Phase 4 will wrap in MainLayout. */}
        {props.children}
      </Show>
    </Show>
  );
}
