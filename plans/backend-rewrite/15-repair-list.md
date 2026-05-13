# Prompt: GET /repair

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Repair Create (14) must be completed first.

---

## Task

Implement the paginated repair list endpoint. Company overview of all repair jobs.

---

## Endpoint

```
GET /repair
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Query Params (validate with Zod)

```ts
{
  page?: number    // default: 1, min: 1
  limit?: number   // default: 20, min: 1, max: 100
}
```

---

## Business Logic

1. Parse and validate query params with Zod (`z.coerce.number()`)
2. Calculate `offset = (page - 1) * limit`
3. Query repairs with total count:
   ```sql
   SELECT r.*, COUNT(*) OVER() AS total_count
   FROM repairs r
   WHERE r.company_id = $1
   ORDER BY r.create_date DESC
   LIMIT $2 OFFSET $3
   ```
4. Return `200`:
   ```ts
   {
     data: {
       repairs: Repair[]    // camelCase, no total_count in each item
       total: number
       page: number
       limit: number
       totalPages: number
     }
   }
   ```

Note: This list does NOT include parts for each repair (too expensive). Parts are fetched on the single repair endpoint.

---

## Files to Edit

- `src/validators/repair.ts` — add `listRepairsQuerySchema`
- `src/services/repairService.ts` — add `listRepairs(companyId, page, limit)`
- `src/controllers/repairController.ts` — add `listRepairs` handler
- `src/routes/repair.ts` — add route

---

## Why (improvements over old code)

- Old code returned `{ repairs, total, page, totalPages }` — `totalPages` was added but `limit` was missing making the client re-calculate
- Parts were sometimes eagerly loaded causing slow list queries

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Returns 200 with paginated shape
- [x] `repairs` only contains records for the requesting company
- [x] Default pagination applied when no query params
- [x] `page=2&limit=1` returns correct slice
- [x] Empty → `repairs: []`, `total: 0`
- [x] `parts` field is NOT included in list items (performance)
