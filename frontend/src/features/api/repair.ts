import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query';
import { api } from '@/lib/api';
import type {
  Repair, Part, CreateRepairPayload, UpdateRepairPayload,
  FinishRepairPayload, ListParams,
} from '@/types';

interface PaginatedRepairs {
  repairs: Repair[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── List ──────────────────────────────────────
export function useRepairs(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params();
    return {
      queryKey: ['repairs', 'list', page, limit] as const,
      queryFn: () => api.get<{ data: PaginatedRepairs }>(`repair?page=${page}&limit=${limit}`),
    };
  });
}

// ── Single repair (with parts) ────────────────
export function useRepair(repairID: () => string) {
  return createQuery(() => ({
    queryKey: ['repairs', repairID()] as const,
    queryFn: () =>
      api.get<{ data: { repair: Repair; parts: Part[] } }>(`repair/${repairID()}`),
    enabled: !!repairID(),
  }));
}

// ── Create ────────────────────────────────────
export function useCreateRepair() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ carID, ...body }: { carID: string } & CreateRepairPayload) =>
      api.post<{ data: { repair: Repair; parts: Part[] } }>(`repair/${carID}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }));
}

// ── Update ────────────────────────────────────
export function useUpdateRepair() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ repairID, ...body }: UpdateRepairPayload) =>
      api.patch<{ data: { repair: Repair; parts: Part[] } }>(`repair/${repairID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['repairs'] });
      qc.invalidateQueries({ queryKey: ['repairs', vars.repairID] });
    },
  }));
}

// ── Finish ────────────────────────────────────
export function useFinishRepair() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ repairID, ...body }: FinishRepairPayload) =>
      api.post<{ data: Repair }>(`repair/finished/${repairID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['repairs'] });
      qc.invalidateQueries({ queryKey: ['repairs', vars.repairID] });
    },
  }));
}

// ── Delete ────────────────────────────────────
export function useDeleteRepair() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: (repairID: string) => api.delete<void>(`repair/${repairID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }));
}

// ── Bulk update ───────────────────────────────
export function useBulkUpdateRepairs() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: (repairs: UpdateRepairPayload[]) =>
      api.post<{ data: { updated: number } }>('repairs/updates', { repairs }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }));
}
