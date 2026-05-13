# Prompt: DELETE /car/:carID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Car Create (08) must be completed first.

---

## Task

Implement the delete car endpoint. Removes a vehicle from the company's records. Must verify ownership before deleting.

---

## Endpoint

```
DELETE /car/:carID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Business Logic

1. Fetch car by ID → `404 { error: 'Car not found' }` if not found
2. Check `car.company_id === req.companyId` → `403 { error: 'Access denied' }` if mismatch
3. Delete the car:
   ```sql
   DELETE FROM cars WHERE id = $1
   ```
4. Return `204 No Content` (no body)

> Consider whether repairs linked to this car should be cascade-deleted or blocked. Recommend: cascade delete via DB foreign key constraint `ON DELETE CASCADE` on `repairs.car_id`. Document this assumption in a comment.

---

## Files to Edit

- `src/services/carService.ts` — add `deleteCar(carId, companyId)`
- `src/controllers/carController.ts` — add `deleteCar` handler
- `src/routes/car.ts` — add route

---

## Why (improvements over old code)

- Old code returned a JSON success message on delete — REST convention is 204 No Content
- Old code did not verify ownership before deleting

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Valid delete → 204 with no body
- [x] Non-existent carID → 404
- [x] Car from different company → 403
- [x] After delete, `GET /car/:carID` returns 404
