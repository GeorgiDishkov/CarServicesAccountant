# Prompt: DELETE /employers/:employerID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Employers List (21) must be completed first.

---

## Task

Implement the delete employer endpoint. Removes an employee from the company.

---

## Endpoint

```
DELETE /employers/:employerID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Business Logic

1. Fetch employer → `404 { error: 'Employer not found' }` if not found
2. Check `employer.company_id === req.companyId` → `403 { error: 'Access denied' }` if mismatch
3. Delete:
   ```sql
   DELETE FROM employers WHERE id = $1
   ```
4. Return `204 No Content`

---

## Files to Edit

- `src/services/employerService.ts` — add `deleteEmployer(empId, companyId)`
- `src/controllers/employerController.ts` — add `deleteEmployer` handler
- `src/routes/employers.ts` — add route

---

## Why (improvements over old code)

- Old code returned a JSON success message — REST convention for delete is 204

---

## Tests to Write

File: `src/__tests__/employers.test.ts`

- [x] Valid delete → 204
- [x] Non-existent employerID → 404
- [x] Employer from different company → 403
- [x] After delete, `GET /employers/:empId` returns 404
