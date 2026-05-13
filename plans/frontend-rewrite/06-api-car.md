# Prompt: Car API Hooks (TanStack Query)

> **Status**
> - [x] Implemented

---

## Context

See [_context.md](./_context.md). API Client (03) must be done first.

---

## Task

Build TanStack Solid Query hooks for all car endpoints.

---

## Implementation Steps

- [x] **1.** Create `src/features/api/car.ts`
- [x] **2.** Implement `useCars(params)` — `GET /car?page=...&limit=...`, reactive on `page()`/`limit()`
- [x] **3.** Implement `useCar(carID)` — `GET /car/:carID`, gated by `enabled: !!carID()`
- [x] **4.** Implement `useCarsByMarkModel(mark, model)` — `GET /car/search/:mark/:model`, gated when both are truthy
- [x] **5.** Implement `useCreateCar()` — `POST /car`, invalidates `['cars']` on success
- [x] **6.** Implement `useUpdateCar()` — `PATCH /car/:carID`, invalidates `['cars']` and `['cars', id]`
- [x] **7.** Implement `useDeleteCar()` — `DELETE /car/:carID`, invalidates `['cars']`

---

## Verification

- [x] `npx tsc --noEmit` runs clean
- [x] Each hook returns the right shape — consumers in `routes/(protected)/index.tsx`, `cars/add.tsx`, `dashboard.tsx` access `.isPending`, `.isError`, `.data.data.items` etc. and all type-check
- [x] Query options are passed as a **function** (`() => ({ ... })`) so signal access stays reactive — code-verified in every hook
- [ ] Creating a car triggers an automatic refetch of the list _(requires live DB)_ — code-verified: `useCreateCar.onSuccess` calls `qc.invalidateQueries({ queryKey: ['cars'] })`

---

## File: `src/features/api/car.ts`

```ts
import { createQuery, createMutation, useQueryClient } from '@tanstack/solid-query'
import { api } from '@/lib/api'
import type {
  Car, CreateCarPayload, UpdateCarPayload,
  PaginatedResponse, ListParams,
} from '@/types'

// ── List ──────────────────────────────────────
export function useCars(params: () => ListParams) {
  return createQuery(() => {
    const { page = 1, limit = 20 } = params()
    return {
      queryKey: ['cars', 'list', page, limit] as const,
      queryFn:  () => api.get<PaginatedResponse<Car>>(`car?page=${page}&limit=${limit}`),
    }
  })
}

// ── Single car ────────────────────────────────
export function useCar(carID: () => string) {
  return createQuery(() => ({
    queryKey: ['cars', carID()] as const,
    queryFn:  () => api.get<{ data: Car }>(`car/${carID()}`),
    enabled:  !!carID(),
  }))
}

// ── Search by mark/model ──────────────────────
export function useCarsByMarkModel(mark: () => string, model: () => string) {
  return createQuery(() => ({
    queryKey: ['cars', 'search', mark(), model()] as const,
    queryFn:  () => api.get<{ data: Car[] }>(`car/search/${mark()}/${model()}`),
    enabled:  !!mark() && !!model(),
  }))
}

// ── Create ────────────────────────────────────
export function useCreateCar() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: (body: CreateCarPayload) =>
      api.post<{ data: Car }>('car', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cars'] }),
  }))
}

// ── Update ────────────────────────────────────
export function useUpdateCar() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: ({ carID, ...body }: UpdateCarPayload) =>
      api.patch<{ data: Car }>(`car/${carID}`, body),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['cars'] })
      qc.invalidateQueries({ queryKey: ['cars', vars.carID] })
    },
  }))
}

// ── Delete ────────────────────────────────────
export function useDeleteCar() {
  const qc = useQueryClient()
  return createMutation(() => ({
    mutationFn: (carID: string) => api.delete<void>(`car/${carID}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cars'] }),
  }))
}
```

---

## Usage Example

```tsx
const [page, setPage] = createSignal(1)
const cars = useCars(() => ({ page: page(), limit: 20 }))

// In JSX:
<Show when={!cars.isLoading} fallback={<Spinner />}>
  <For each={cars.data?.data ?? []}>
    {(car) => <CarCard car={car} />}
  </For>
</Show>
```

> **Critical Solid pattern:** Query options must be a **function** (`() => ({...})`). This makes the options reactive — when a signal inside the function changes, the query re-runs with the new params. Don't pass a plain object.
