# Prompt: PATCH /cashbox/:id

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Cashbox Get (25) must be completed first.

---

## Task

Implement the update cashbox endpoint. Admin manually adjusts financial figures like additional costs and employee salaries. The old backend used `POST` — we use the correct `PATCH`.

---

## Endpoint

```
PATCH /cashbox/:id
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

All optional, at least one required:
```ts
{
  totalAmount?: number
  totalForMonth?: number
  additionalCosts?: number
  employersSalary?: number
  profit?: number
  cost?: number
}
```

Return `400 { error: 'No fields to update' }` if body is empty.

---

## Business Logic

1. Validate body with Zod
2. Fetch cashbox → `404` if not found
3. Check `cashbox.company_id === req.companyId` → `403` if mismatch
4. Build dynamic UPDATE:
   ```sql
   UPDATE cash_boxes SET col1=$1, ..., updated_at=NOW() WHERE id=$N RETURNING *
   ```
5. Return `200 { data: updatedCashbox }` (camelCase)

---

## Files to Edit

- `src/validators/cashbox.ts` — add `updateCashboxSchema`
- `src/services/cashboxService.ts` — add `updateCashbox(cashboxId, companyId, data)`
- `src/controllers/cashboxController.ts` — add `updateCashbox` handler
- `src/routes/cashbox.ts` — add route

---

## Why (improvements over old code)

- Old endpoint used `POST` instead of `PATCH`
- Old code did not verify company ownership of the cashbox before updating

---

## Tests to Write

File: `src/__tests__/cashbox.test.ts`

- [x] Partial update (one field) → 200, only that field changed
- [x] Full update → 200 with all new values
- [x] Empty body → 400
- [x] Non-existent cashbox ID → 404
- [x] Cashbox from different company → 403
- [x] Numeric fields stored correctly (not converted to strings)
