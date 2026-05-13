# Prompt: POST /repair/finished/:repairID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the mark-repair-finished endpoint. A dedicated endpoint for closing out a repair job — setting finished, paid, and the end date. Kept separate from the general update endpoint to make this specific action clear and auditable.

---

## Endpoint

```
POST /repair/finished/:repairID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

> **Note:** Register this route BEFORE `PATCH /repair/:repairID` in the router to avoid `finished` being matched as a repairID.

---

## Request Body (validate with Zod)

```ts
{
  finished: boolean   // required
  paid: boolean       // required
  endDate: string     // ISO date string, required
}
```

---

## Business Logic

1. Validate body with Zod
2. Fetch repair → `404` if not found
3. Check `repair.company_id === req.companyId` → `403` if mismatch
4. Update:
   ```sql
   UPDATE repairs
   SET finished = $1, paid = $2, end_date = $3, updated_at = NOW()
   WHERE id = $4
   RETURNING *
   ```
5. Return `200 { data: repair }` (camelCase)

---

## Files to Edit

- `src/validators/repair.ts` — add `finishRepairSchema`
- `src/services/repairService.ts` — add `finishRepair(repairId, companyId, data)`
- `src/controllers/repairController.ts` — add `finishRepair` handler
- `src/routes/repair.ts` — add route (before `/:repairID`)

---

## Why (improvements over old code)

- Dedicated endpoint makes the "close a job" action explicit in the API contract instead of hiding it inside a general PATCH
- Old code had route ordering issues where `finished` was sometimes matched as a repairID param

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Valid body → 200, `finished` and `paid` updated
- [x] `endDate` stored correctly
- [x] Missing `paid` field → 400 Zod error
- [x] Non-existent repairID → 404
- [x] Repair from different company → 403
