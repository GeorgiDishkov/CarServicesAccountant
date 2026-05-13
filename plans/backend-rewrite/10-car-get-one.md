# Prompt: GET /car/:carID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Car Create (08) must be completed first.

---

## Task

Implement the get single car endpoint. Returns full details for one vehicle. Must verify the car belongs to the requesting company.

---

## Endpoint

```
GET /car/:carID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Path Params

```ts
carID: string  // car ID (integer or UUID depending on your DB schema)
```

---

## Business Logic

1. Query car by ID:
   ```sql
   SELECT * FROM cars WHERE id = $1
   ```
2. If not found → `404 { error: 'Car not found' }`
3. If `car.company_id !== req.companyId` → `403 { error: 'Access denied' }`
4. Return `200 { data: car }` (camelCase keys)

---

## Files to Edit

- `src/services/carService.ts` — add `getCarById(carId)`
- `src/controllers/carController.ts` — add `getCar` handler
- `src/routes/car.ts` — add route

---

## Why (improvements over old code)

- Old code included `company_id` in the WHERE clause directly, returning 404 for both "not found" and "wrong company" — a 403 is more semantically correct when the resource exists but belongs to another tenant

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Valid carID for own company → 200 with car data
- [x] Non-existent carID → 404
- [x] carID belonging to a different company → 403
- [x] Response keys are camelCase
