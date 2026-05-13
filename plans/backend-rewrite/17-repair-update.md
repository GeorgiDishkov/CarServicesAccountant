# Prompt: PATCH /repair/:repairID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the update repair endpoint. Accepts partial fields. If `parts` is provided, the old parts are deleted and the new ones are inserted — all in a single transaction.

---

## Endpoint

```
PATCH /repair/:repairID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

All fields optional, but at least one must be present:
```ts
{
  service?: string[]
  parts?: Array<{
    partName: string
    servicePrice: number
    clientPrice: number
  }>
  priceForLabor?: number
  note?: string
  createDate?: string
  endDate?: string
  finished?: boolean
  paid?: boolean
}
```

Return `400 { error: 'No fields to update' }` if body is empty.

---

## Business Logic

1. Validate body with Zod
2. Fetch repair → `404` if not found
3. Check `repair.company_id === req.companyId` → `403` if mismatch
4. **In a single DB transaction:**
   a. Update repair fields (only the ones provided):
      ```sql
      UPDATE repairs SET col1=$1, ... , updated_at=NOW() WHERE id=$N RETURNING *
      ```
   b. If `parts` is present in the body (even if empty array):
      - Delete existing parts: `DELETE FROM parts WHERE repair_id = $1`
      - If `parts.length > 0`, batch insert new parts
5. Return `200 { data: { repair, parts } }` (camelCase)

---

## Files to Edit

- `src/validators/repair.ts` — add `updateRepairSchema`
- `src/services/repairService.ts` — add `updateRepair(repairId, companyId, data)`
- `src/controllers/repairController.ts` — add `updateRepair` handler
- `src/routes/repair.ts` — add route

---

## Why (improvements over old code)

- Old code always deleted and re-inserted parts even if parts weren't in the update body — wasteful and risky
- Old code did this in two separate queries outside a transaction

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Update non-parts fields only → 200, parts unchanged
- [x] Update with `parts` provided → old parts replaced, new ones returned
- [x] Update with `parts: []` → all parts deleted
- [x] Empty body → 400
- [x] Non-existent repairID → 404
- [x] Repair from different company → 403
- [x] Parts replacement is atomic (if insert fails, repair update also rolls back)
