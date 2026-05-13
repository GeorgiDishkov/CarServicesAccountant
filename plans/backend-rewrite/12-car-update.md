# Prompt: PATCH /car/:carID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Car Create (08) must be completed first.

---

## Task

Implement the update car endpoint. Accepts a partial set of fields and updates only what is provided. The old backend used `POST /car/update/:carID` — we use the correct `PATCH` method.

---

## Endpoint

```
PATCH /car/:carID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

All fields optional, but at least one must be present:
```ts
{
  owner?: string
  carNumber?: string
  phoneNumber?: string
  carModel?: string
  carMark?: string
  buildDate?: string
  carVIN?: string
}
```

Return `400 { error: 'No fields to update' }` if body is empty.

---

## Business Logic

1. Validate body with Zod (`.partial()` + refine at least one key present)
2. Fetch car by ID → `404` if not found
3. Check `car.company_id === req.companyId` → `403` if mismatch
4. If `carNumber` is being changed, check uniqueness for this company (excluding current car):
   ```sql
   SELECT id FROM cars WHERE car_number = $1 AND company_id = $2 AND id != $3
   ```
   → `409 { error: 'Plate number already in use' }` if found
5. Build dynamic UPDATE query using only the provided fields:
   ```sql
   UPDATE cars SET col1=$1, col2=$2, updated_at=NOW() WHERE id=$N RETURNING *
   ```
6. Return `200 { data: updatedCar }` (camelCase)

---

## Files to Edit

- `src/validators/car.ts` — add `updateCarSchema`
- `src/services/carService.ts` — add `updateCar(carId, companyId, data)`
- `src/controllers/carController.ts` — add `updateCar` handler
- `src/routes/car.ts` — add route

---

## Why (improvements over old code)

- Old endpoint was `POST /car/update/:carID` — semantically wrong, should be PATCH
- Old code did not check ownership before updating — any authenticated user could update any car ID
- Old code rebuilt the full row instead of only updating changed fields

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Partial update (only `owner`) → 200, only `owner` changed
- [x] Full update → 200 with all new values
- [x] Empty body → 400
- [x] Non-existent carID → 404
- [x] Car from different company → 403
- [x] New `carNumber` conflicts with existing → 409
- [x] Changing `carNumber` to same value (own plate) → 200 (no false conflict)
