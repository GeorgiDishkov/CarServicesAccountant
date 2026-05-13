# Prompt: GET /employers

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the paginated employers list endpoint. Company admin uses this to see all staff members.

---

## Endpoint

```
GET /employers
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

1. Parse and validate query params
2. Query employers scoped to company:
   ```sql
   SELECT id, company_id, username, email, phone_number, role, created_at, updated_at,
          COUNT(*) OVER() AS total_count
   FROM employers
   WHERE company_id = $1
   ORDER BY created_at ASC
   LIMIT $2 OFFSET $3
   ```
   **Never SELECT password.**
3. Return `200`:
   ```ts
   {
     data: {
       employers: Employer[]   // camelCase, no password
       total: number
       page: number
       limit: number
       totalPages: number
     }
   }
   ```

---

## Files to Create / Edit

- `src/validators/employer.ts` — add `listEmployersQuerySchema`
- `src/services/employerService.ts` — add `listEmployers(companyId, page, limit)`
- `src/controllers/employerController.ts` — add `listEmployers` handler
- `src/routes/employers.ts` — wire up route
- `src/server.ts` — mount employers router at `/employers`

---

## Why (improvements over old code)

- Old code used `SELECT *` then manually deleted the password field from the result object — fragile
- Explicitly listing columns in the query is safer and prevents accidental data leaks

---

## Tests to Write

File: `src/__tests__/employers.test.ts`

- [x] Returns 200 with paginated shape
- [x] `password` field is NOT in any employer object
- [x] Results scoped to company
- [x] Default pagination applied
- [x] Empty → `employers: []`, `total: 0`
