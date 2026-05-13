import { Router } from '@solidjs/router';
import { FileRoutes } from '@solidjs/start/router';
import { Suspense } from 'solid-js';
import { QueryClientProvider } from '@tanstack/solid-query';
import { queryClient } from './lib/queryClient';
import { TokenRenewer } from './features/auth/TokenRenewer';
import './styles/global.scss';

export default function App() {
  return (
    <Router
      root={(props) => (
        <QueryClientProvider client={queryClient}>
          <TokenRenewer />
          <Suspense>{props.children}</Suspense>
        </QueryClientProvider>
      )}
    >
      <FileRoutes />
    </Router>
  );
}
