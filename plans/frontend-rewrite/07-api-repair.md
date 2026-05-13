# Prompt: Repair API Hooks (TanStack Query)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). API Client (03) must be done first.

---

## Task

Build TanStack Solid Query hooks for all repair endpoints.

---

## Implementation Steps

- [x] **1.** Create `src/features/api/repair.ts`
- [x] **2.** Implement `useRepairs(params)` — `GET /repair?page=...&limit=...`
- [x] **3.** Implement `useRepair(repairID)` — `GET /repair/:repairID` (returns repair + parts)
- [x] **4.** Implement `useCreateRepair()` — `POST /repair/:carID` (note: `carID` in URL, not body), invalidates `['repairs']`
- [x] **5.** Implement `useUpdateRepair()` — `PATCH /repair/:repairID`, invalidates `['repairs']` and `['repairs', id]`
- [x] **6.** Implement `useFinishRepair()` — `POST /repair/finished/:repairID` (separate from update — marks completion)
- [x] **7.** Implement `useDeleteRepair()` — `DELETE /repair/:repairID`
- [x] **8.** Implement `useBulkUpdateRepairs()` — `POST /repairs/updates` (batch endpoint)

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [x] All seven hooks export and are properly typed (`useRepairs`, `useRepair`, `useCreateRepair`, `useUpdateRepair`, `useFinishRepair`, `useDeleteRepair`, `useBulkUpdateRepairs`)
- [x] `useRepair` returns `{ repair, parts }` — code-verified: typed as `{ data: { repair: Repair; parts: Part[] } }`
- [x] `useCreateRepair` accepts `{ carID, ...body }` and puts `carID` in the URL — code-verified: `` `repair/${carID}` ``
- [x] `useFinishRepair` is distinct from `useUpdateRepair` — code-verified: `POST repair/finished/:id` vs `PATCH repair/:id`

---

## File: `src/features/api/repair.ts`

```ts
import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query'
import { api } from '@/lib/api'
import type {
  Repair, Part, CreateRepairPayload, UpdateRepairPayload,
  FinishRepairPayload, PaginatedResponse, ListParams,
} from '@/types'

// ── List ──────────────────────────────────────
export function useRepairs(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params()
    return {
      queryKey: ['repairs', 'list', page, limit] as const,
      queryFn:  () => api.get<PaginatedResponse<Repair>>(`repair?page=${page}&limit=${limit}`),
    }
  })
}

// ── Single repair (with parts) ────────────────
export function useRepair(repairID: () => string) {
  return createQuery(() => ({
    queryKey: ['repairs', repairID()] as const,
    queryFn:  () => api.get<{ data: { repair: Repair; parts: Part[] } }>(`repair/${repairID()}`),
    enabled:  !!repairID(),
  }))
}

// ── Create ────────────────────────────────────
export function useCreateRepair() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ carID, ...body }: { carID: string } & CreateRepairPayload) =>
      api.post<{ data: Repair }>(`repair/${carID}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }))
}

// ── Update ────────────────────────────────────
export function useUpdateRepair() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ repairID, ...body }: UpdateRepairPayload) =>
      api.patch<{ data: Repair }>(`repair/${repairID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['repairs'] })
      qc.invalidateQueries({ queryKey: ['repairs', vars.repairID] })
    },
  }))
}

// ── Finish / mark paid ────────────────────────
export function useFinishRepair() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ repairID, ...body }: FinishRepairPayload) =>
      api.post<{ data: Repair }>(`repair/finished/${repairID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['repairs'] })
      qc.invalidateQueries({ queryKey: ['repairs', vars.repairID] })
    },
  }))
}

// ── Delete ────────────────────────────────────
export function useDeleteRepair() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: (repairID: string) => api.delete<void>(`repair/${repairID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }))
}

// ── Bulk update ───────────────────────────────
export function useBulkUpdateRepairs() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: (repairs: UpdateRepairPayload[]) =>
      api.post<{ data: { updated: number } }>('repairs/updates', { repairs }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repairs'] }),
  }))
}
```
