# Prompt: DELETE /repair/:repairID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the delete repair endpoint. Removes the repair and all its associated parts. Parts cascade should be handled at the DB level.

---

## Endpoint

```
DELETE /repair/:repairID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Business Logic

1. Fetch repair → `404 { error: 'Repair not found' }` if not found
2. Check `repair.company_id === req.companyId` → `403 { error: 'Access denied' }` if mismatch
3. Delete repair:
   ```sql
   DELETE FROM repairs WHERE id = $1
   ```
   Parts are deleted automatically via `ON DELETE CASCADE` on `parts.repair_id` foreign key.
4. Return `204 No Content`

---

## Files to Edit

- `src/services/repairService.ts` — add `deleteRepair(repairId, companyId)`
- `src/controllers/repairController.ts` — add `deleteRepair` handler
- `src/routes/repair.ts` — add route

---

## Why (improvements over old code)

- Old code returned a JSON message on delete — REST convention is 204
- Old code explicitly deleted parts in a separate query before deleting the repair — relying on the DB constraint is cleaner and safer

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Valid delete → 204
- [x] Non-existent repairID → 404
- [x] Repair from different company → 403
- [x] After delete, associated parts are also gone from DB
- [x] `GET /repair/:repairID` after delete → 404
