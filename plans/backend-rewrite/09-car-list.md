# Prompt: GET /car

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Car Create (08) must be completed first.

---

## Task

Implement the paginated car list endpoint. Companies browse all vehicles they have on record.

---

## Endpoint

```
GET /car
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Query Params (validate with Zod)

```ts
{
  page?: number   // default: 1, min: 1
  limit?: number  // default: 20, min: 1, max: 100
}
```

---

## Business Logic

1. Parse and validate query params (coerce strings to numbers with `z.coerce.number()`)
2. Calculate `offset = (page - 1) * limit`
3. Run two queries (or one with `COUNT(*) OVER()`):
   ```sql
   SELECT *, COUNT(*) OVER() AS total_count
   FROM cars
   WHERE company_id = $1
   ORDER BY created_at DESC
   LIMIT $2 OFFSET $3
   ```
4. Return `200`:
   ```ts
   {
     data: {
       items: Car[]        // camelCase, no total_count field in each item
       total: number       // total rows matching (for pagination UI)
       page: number
       limit: number
       totalPages: number  // Math.ceil(total / limit)
     }
   }
   ```

Return `{ data: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 } }` when no cars — never 404.

---

## Files to Edit

- `src/validators/car.ts` — add `listCarsQuerySchema`
- `src/services/carService.ts` — add `listCars(companyId, page, limit)`
- `src/controllers/carController.ts` — add `listCars` handler
- `src/routes/car.ts` — add route

---

## Why (improvements over old code)

- Old code returned `{ data, total, page, limit }` inconsistently — sometimes `data`, sometimes `cars`
- Old code didn't validate query param types, so `page=abc` caused a crash
- Old code had no `totalPages` field — frontend had to calculate it

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Returns 200 with paginated response shape
- [x] `items` only contains cars for the requesting company
- [x] Default pagination (no query params) → page 1, limit 20
- [x] `page=2&limit=1` with 3 cars → returns 1 item, total=3, totalPages=3
- [x] No cars in DB → `items: []`, `total: 0` (not 404)
- [x] `page=abc` → 400 Zod error
