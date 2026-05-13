import { createStore } from 'solid-js/store';
import type { AuthUser, RawAuthResponse, AuthResponse } from '@/types';

interface AuthState {
  user: AuthUser | null;
  companyId: string | null;
  isCompany: boolean;
  cashBoxId: string | null;
  isInitialized: boolean; // false until first /auth/protection resolves
}

const [authState, setAuthState] = createStore<AuthState>({
  user: null,
  companyId: null,
  isCompany: false,
  cashBoxId: null,
  isInitialized: false,
});

// Readonly access to the store (Solid auto-tracks)
export const auth = authState;

export function setCredentials(payload: AuthResponse): void {
  setAuthState({
    user: payload.user,
    companyId: payload.companyId,
    isCompany: payload.isCompany,
    cashBoxId: payload.cashBoxId ?? null,
    isInitialized: true,
  });
}

export function clearCredentials(): void {
  setAuthState({
    user: null,
    companyId: null,
    isCompany: false,
    cashBoxId: null,
    isInitialized: true, // initialized: we know user is NOT logged in
  });
}

/**
 * Normalize the backend `RawAuthResponse` (which has snake_case-ish variants
 * and nested `company` for the company-login flow) into a flat `AuthResponse`.
 */
export function toAuthResponse(raw: RawAuthResponse): AuthResponse {
  // Protection endpoint returns a wrapped `{ type, user, token }` shape —
  // unwrap that case to use the inner `user`.
  if (raw.user && raw.type) {
    return {
      user: raw.user,
      companyId: raw.user.companyId,
      isCompany: raw.type === 'company',
      cashBoxId: raw.cashBoxId ?? null,
    };
  }

  const isCompany = raw.role === 'company' || !!raw.company;

  const user: AuthUser = {
    id: raw.id ?? raw._id ?? '',
    username: raw.username,
    email: raw.email,
    role: raw.role,
    companyId: raw.companyId ?? raw.company?.id ?? '',
  };

  return {
    user,
    companyId: raw.companyId ?? raw.company?.id ?? '',
    isCompany,
    cashBoxId: raw.cashBoxId ?? null,
  };
}

// ── Selectors ─────────────────────────────────────
export const selectIsAuthenticated = () => !!authState.user;
export const selectCompanyId       = () => authState.companyId;
export const selectCashBoxId       = () => authState.cashBoxId;
export const selectIsInitialized   = () => authState.isInitialized;
export const selectIsCompany       = () => authState.isCompany;
export const selectCurrentUser     = () => authState.user;
