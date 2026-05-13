# Prompt: POST /repairs/updates

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the batch repair update endpoint. The UI allows selecting multiple repairs and updating them together (e.g. mark all as paid). All updates must run in a single transaction — if one fails, all roll back.

---

## Endpoint

```
POST /repairs/updates
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

```ts
{
  repairs: Array<{
    id: string           // repair ID, required
    service?: string[]
    priceForLabor?: number
    note?: string
    createDate?: string
    endDate?: string
    finished?: boolean
    paid?: boolean
  }>
}
```

- `repairs` array must have at least 1 item
- Each item must have at least one update field besides `id`

Return `400` with Zod errors if validation fails.

---

## Business Logic

1. Validate body with Zod
2. **In a single DB transaction:**
   - For each repair in the array:
     a. Fetch repair — if not found → throw (transaction rolls back) → `404`
     b. Check `repair.company_id === req.companyId` → throw if mismatch → `403`
     c. Build and execute UPDATE for provided fields
3. Return `200 { data: { updated: repairs.length } }`

---

## Files to Create / Edit

- `src/validators/repairs.ts` — add `batchUpdateRepairsSchema`
- `src/services/repairService.ts` — add `batchUpdateRepairs(companyId, repairs[])`
- `src/controllers/repairsController.ts` — add `batchUpdate` handler
- `src/routes/repairs.ts` — wire up route
- `src/server.ts` — mount repairs router at `/repairs`

---

## Why (improvements over old code)

- Old code ran updates sequentially with no transaction — partial success was possible (some repairs updated, others not)
- Old code had no ownership check per repair in the batch

---

## Tests to Write

File: `src/__tests__/repairs.test.ts`

- [x] Valid batch → 200 with `{ updated: N }`
- [x] All repairs updated in DB
- [x] One repair ID not found → 404, no repairs updated (transaction rolled back)
- [x] One repair from different company → 403, no repairs updated
- [x] Empty `repairs` array → 400
- [x] Body missing `repairs` key → 400
