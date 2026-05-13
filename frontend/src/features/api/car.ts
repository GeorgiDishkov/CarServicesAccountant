import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query';
import { api } from '@/lib/api';
import type {
  Car, CreateCarPayload, UpdateCarPayload, ListParams,
} from '@/types';

interface PaginatedCars {
  items: Car[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── List ──────────────────────────────────────
export function useCars(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params();
    return {
      queryKey: ['cars', 'list', page, limit] as const,
      queryFn: () => api.get<{ data: PaginatedCars }>(`car?page=${page}&limit=${limit}`),
    };
  });
}

// ── Single car ────────────────────────────────
export function useCar(carID: () => string) {
  return createQuery(() => ({
    queryKey: ['cars', carID()] as const,
    queryFn: () => api.get<{ data: Car }>(`car/${carID()}`),
    enabled: !!carID(),
  }));
}

// ── Search by mark/model ──────────────────────
export function useCarsByMarkModel(mark: () => string, model: () => string) {
  return createQuery(() => ({
    queryKey: ['cars', 'search', mark(), model()] as const,
    queryFn: () => api.get<{ data: Car[] }>(`car/search/${mark()}/${model()}`),
    enabled: !!mark() && !!model(),
  }));
}

// ── Create ────────────────────────────────────
export function useCreateCar() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: (body: CreateCarPayload) => api.post<{ data: Car }>('car', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cars'] }),
  }));
}

// ── Update ────────────────────────────────────
export function useUpdateCar() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: ({ carID, ...body }: UpdateCarPayload) =>
      api.patch<{ data: Car }>(`car/${carID}`, body),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['cars'] });
      qc.invalidateQueries({ queryKey: ['cars', vars.carID] });
    },
  }));
}

// ── Delete ────────────────────────────────────
export function useDeleteCar() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: (carID: string) => api.delete<void>(`car/${carID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cars'] }),
  }));
}
