# Prompt: GET /repair/:repairID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the get single repair endpoint. Returns full repair details including all associated parts.

---

## Endpoint

```
GET /repair/:repairID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Business Logic

1. Query repair by ID:
   ```sql
   SELECT * FROM repairs WHERE id = $1
   ```
2. If not found → `404 { error: 'Repair not found' }`
3. If `repair.company_id !== req.companyId` → `403 { error: 'Access denied' }`
4. Query parts for this repair:
   ```sql
   SELECT * FROM parts WHERE repair_id = $1
   ```
5. Return `200`:
   ```ts
   {
     data: {
       repair: { ...repairFields (camelCase) },
       parts: [ ...partFields (camelCase) ]  // empty array if no parts, never null
     }
   }
   ```

---

## Files to Edit

- `src/services/repairService.ts` — add `getRepairById(repairId, companyId)`
- `src/controllers/repairController.ts` — add `getRepair` handler
- `src/routes/repair.ts` — add route

---

## Why (improvements over old code)

- Old code returned `null` for parts if none existed instead of an empty array — caused frontend null checks everywhere

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Valid repairID → 200 with repair + parts array
- [x] Repair with no parts → `parts: []` not `null`
- [x] Non-existent repairID → 404
- [x] Repair from different company → 403
