import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query';
import { api } from '@/lib/api';
import type { CashBox, UpdateCashBoxPayload } from '@/types';

export function useCashbox(id: () => string | null) {
  return createQuery(() => ({
    queryKey: ['cashbox', id()] as const,
    queryFn: () => api.get<{ data: CashBox }>(`cashbox/${id()}`),
    enabled: !!id(),
  }));
}

export function useUpdateCashbox() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ id, ...body }: UpdateCashBoxPayload) =>
      api.patch<{ data: CashBox }>(`cashbox/${id}`, body),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['cashbox', vars.id] }),
  }));
}
