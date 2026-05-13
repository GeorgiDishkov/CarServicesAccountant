# Prompt: GET /car/:mark/:model

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Car Create (08) must be completed first.

---

## Task

Implement the search-by-mark-and-model endpoint. Mechanics use this to quickly pull up all cars of a specific make and model (e.g. all BMW 320i in the system).

---

## Endpoint

```
GET /car/search/:mark/:model
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

> **Note:** Use `/car/search/:mark/:model` (with the `search` prefix) instead of `/car/:mark/:model` to avoid route conflicts with `/car/:carID`.

---

## Path Params

```ts
mark: string   // e.g. "BMW" — case-insensitive search
model: string  // e.g. "320i" — case-insensitive search
```

---

## Business Logic

1. Query cars using case-insensitive match:
   ```sql
   SELECT * FROM cars
   WHERE company_id = $1
     AND LOWER(car_mark) = LOWER($2)
     AND LOWER(car_model) = LOWER($3)
   ORDER BY created_at DESC
   ```
2. Return `200 { data: cars }` — always an array, even if empty (never 404)

---

## Files to Edit

- `src/services/carService.ts` — add `searchCarsByMarkAndModel(companyId, mark, model)`
- `src/controllers/carController.ts` — add `searchCars` handler
- `src/routes/car.ts` — add route (ensure it's registered BEFORE `/:carID` to avoid conflict)

---

## Why (improvements over old code)

- Old code used `/car/:mark/:model` which conflicted with `/car/:carID` — route ordering was fragile
- Old code did exact-match string comparison (case-sensitive) — `BMW` vs `bmw` returned different results

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Returns matching cars for exact mark+model
- [x] Match is case-insensitive (`bmw` matches `BMW`)
- [x] Returns empty array when no matches (not 404)
- [x] Results scoped to company — does not return cars from other companies
