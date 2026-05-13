import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query';
import { api } from '@/lib/api';
import type { Employer, UpdateEmployerPayload, ListParams } from '@/types';

interface PaginatedEmployers {
  employers: Omit<Employer, 'password' | never>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── List ──────────────────────────────────────
export function useEmployers(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params();
    return {
      queryKey: ['employers', 'list', page, limit] as const,
      queryFn: () =>
        api.get<{ data: PaginatedEmployers }>(`employers?page=${page}&limit=${limit}`),
    };
  });
}

// ── Single ────────────────────────────────────
export function useEmployer(empId: () => string) {
  return createQuery(() => ({
    queryKey: ['employers', empId()] as const,
    queryFn: () => api.get<{ data: Employer }>(`employers/${empId()}`),
    enabled: !!empId(),
  }));
}

// ── Update ────────────────────────────────────
export function useUpdateEmployer() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ employerID, ...body }: UpdateEmployerPayload) =>
      api.patch<{ data: { message: string } }>(`employers/${employerID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['employers'] });
      qc.invalidateQueries({ queryKey: ['employers', vars.employerID] });
    },
  }));
}

// ── Delete ────────────────────────────────────
export function useDeleteEmployer() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: (employerID: string) => api.delete<void>(`employers/${employerID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employers'] }),
  }));
}
