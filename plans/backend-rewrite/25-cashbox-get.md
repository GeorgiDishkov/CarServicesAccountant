# Prompt: GET /cashbox/:id

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the get cashbox endpoint. Returns the financial summary for a company — this is the data displayed on the financial dashboard.

---

## Endpoint

```
GET /cashbox/:id
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Path Params

```ts
id: string  // cashbox ID
```

---

## Business Logic

1. Query cashbox:
   ```sql
   SELECT * FROM cash_boxes WHERE id = $1
   ```
2. If not found → `404 { error: 'Cashbox not found' }`
3. Check `cashbox.company_id === req.companyId` → `403 { error: 'Access denied' }` if mismatch
4. Return `200`:
   ```ts
   {
     data: {
       id: string
       companyId: string
       totalAmount: number
       totalForMonth: number
       additionalCosts: number
       employersSalary: number
       profit: number
       cost: number
       createdAt: string
       updatedAt: string
     }
   }
   ```

---

## Files to Create / Edit

- `src/services/cashboxService.ts` — add `getCashbox(cashboxId, companyId)`
- `src/controllers/cashboxController.ts` — add `getCashbox` handler
- `src/routes/cashbox.ts` — wire up route
- `src/server.ts` — mount cashbox router at `/cashbox`

---

## Why (improvements over old code)

- Old code queried by ID only (no company_id check) — any authenticated user with a cashbox ID could read any company's financials

---

## Tests to Write

File: `src/__tests__/cashbox.test.ts`

- [x] Valid request → 200 with all financial fields
- [x] Non-existent ID → 404
- [x] Cashbox from different company → 403
- [x] All numeric fields present (not null/undefined)
