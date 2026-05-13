import { createMutation, useQueryClient } from '@tanstack/solid-query';
import { api } from '@/lib/api';
import { setCredentials, clearCredentials, toAuthResponse } from '@/stores/auth';
import type {
  LoginPayload, RawAuthResponse,
  RegisterCompanyPayload, RegisterEmployerPayload,
} from '@/types';

function unwrap(res: any): RawAuthResponse {
  return res?.data ?? res;
}

// ── Login (employer) ──────────────────────────
export function useLoginEmployer() {
  return createMutation(() => ({
    mutationFn: async (body: LoginPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/login', body);
      const payload = unwrap(res);
      setCredentials(toAuthResponse(payload));
      return payload;
    },
  }));
}

// ── Login (company) ───────────────────────────
export function useLoginCompany() {
  return createMutation(() => ({
    mutationFn: async (body: LoginPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/login/company', body);
      const payload = unwrap(res);
      setCredentials(toAuthResponse(payload));
      return payload;
    },
  }));
}

// ── Register (employer) ───────────────────────
export function useRegisterEmployer() {
  return createMutation(() => ({
    mutationFn: (body: RegisterEmployerPayload) =>
      api.post<{ data: RawAuthResponse }>('auth/register', body),
  }));
}

// ── Register (company) ────────────────────────
export function useRegisterCompany() {
  return createMutation(() => ({
    mutationFn: async (body: RegisterCompanyPayload) => {
      const res = await api.post<{ data: RawAuthResponse }>('auth/register/company', body);
      const payload = unwrap(res);
      setCredentials(toAuthResponse(payload));
      return payload;
    },
  }));
}

// ── Logout ────────────────────────────────────
export function useLogout() {
  const qc = useQueryClient();

  return createMutation(() => ({
    mutationFn: () => api.post<void>('auth/logout'),
    onSuccess: () => {
      clearCredentials();
      qc.clear();
    },
  }));
}
