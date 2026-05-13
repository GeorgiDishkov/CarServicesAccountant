# Prompt: GET /employers/:empId

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Employers List (21) must be completed first.

---

## Task

Implement the get single employer endpoint. Returns an individual employee's profile without the password.

---

## Endpoint

```
GET /employers/:empId
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Business Logic

1. Query employer by ID, explicitly excluding password:
   ```sql
   SELECT id, company_id, username, email, phone_number, role, created_at, updated_at
   FROM employers
   WHERE id = $1
   ```
2. If not found → `404 { error: 'Employer not found' }`
3. Check `employer.company_id === req.companyId` → `403 { error: 'Access denied' }` if mismatch
4. Return `200 { data: employer }` (camelCase)

---

## Files to Edit

- `src/services/employerService.ts` — add `getEmployerById(empId)`
- `src/controllers/employerController.ts` — add `getEmployer` handler
- `src/routes/employers.ts` — add route

---

## Why (improvements over old code)

- Old code used `SELECT *` and deleted the password field after — a future schema change adding another sensitive field would silently leak it

---

## Tests to Write

File: `src/__tests__/employers.test.ts`

- [x] Valid empId → 200 with employer data
- [x] Non-existent empId → 404
- [x] Employer from different company → 403
- [x] `password` not in response
