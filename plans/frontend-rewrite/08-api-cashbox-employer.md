# Prompt: Cashbox + Employer API Hooks (TanStack Query)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). API Client (03) must be done first.

---

## Task

Build TanStack Solid Query hooks for cashbox and employer endpoints.

---

## Implementation Steps

- [x] **1.** Create `src/features/api/cashbox.ts`
- [x] **2.** Implement `useCashbox(id)` — `GET /cashbox/:id`, gated when id is truthy
- [x] **3.** Implement `useUpdateCashbox()` — `PATCH /cashbox/:id`, invalidates `['cashbox', id]`
- [x] **4.** Create `src/features/api/employer.ts`
- [x] **5.** Implement `useEmployers(params)` — `GET /employers?page=...&limit=...`
- [x] **6.** Implement `useEmployer(empId)` — `GET /employers/:empId`
- [x] **7.** Implement `useUpdateEmployer()` — `PATCH /employers/:employerID`, invalidates `['employers']` and `['employers', id]`
- [x] **8.** Implement `useDeleteEmployer()` — `DELETE /employers/:employerID`

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [x] Both files compile and export hooks correctly — used in `reports.tsx` and `employees/index.tsx`
- [x] `useCashbox(() => null)` does not fire a request — code-verified: `enabled: !!id()`
- [ ] Updating an employer triggers a refetch of the employers list _(requires live DB)_ — code-verified: `useUpdateEmployer.onSuccess` calls `qc.invalidateQueries({ queryKey: ['employers'] })`

---

## File: `src/features/api/cashbox.ts`

```ts
import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query'
import { api } from '@/lib/api'
import type { CashBox, UpdateCashBoxPayload } from '@/types'

export function useCashbox(id: () => string | null) {
  return createQuery(() => ({
    queryKey: ['cashbox', id()] as const,
    queryFn:  () => api.get<{ data: CashBox }>(`cashbox/${id()}`),
    enabled:  !!id(),
  }))
}

export function useUpdateCashbox() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ id, ...body }: UpdateCashBoxPayload) =>
      api.patch<{ data: CashBox }>(`cashbox/${id}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['cashbox', vars.id] })
    },
  }))
}
```

---

## File: `src/features/api/employer.ts`

```ts
import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query'
import { api } from '@/lib/api'
import type {
  Employer, UpdateEmployerPayload, PaginatedResponse, ListParams,
} from '@/types'

// ── List ──────────────────────────────────────
export function useEmployers(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params()
    return {
      queryKey: ['employers', 'list', page, limit] as const,
      queryFn:  () => api.get<PaginatedResponse<Employer>>(`employers?page=${page}&limit=${limit}`),
    }
  })
}

// ── Single ────────────────────────────────────
export function useEmployer(empId: () => string) {
  return createQuery(() => ({
    queryKey: ['employers', empId()] as const,
    queryFn:  () => api.get<{ data: Employer }>(`employers/${empId()}`),
    enabled:  !!empId(),
  }))
}

// ── Update ────────────────────────────────────
export function useUpdateEmployer() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ employerID, ...body }: UpdateEmployerPayload) =>
      api.patch<{ data: { message: string } }>(`employers/${employerID}`, body),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['employers'] })
      qc.invalidateQueries({ queryKey: ['employers', vars.employerID] })
    },
  }))
}

// ── Delete ────────────────────────────────────
export function useDeleteEmployer() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: (employerID: string) => api.delete<void>(`employers/${employerID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employers'] }),
  }))
}
```
