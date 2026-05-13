# Prompt: PATCH /employers/:employerID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Employers List (21) must be completed first.

---

## Task

Implement the update employer endpoint. Profile fields can be updated freely. Password change is a separate flow within the same endpoint and requires the current password for verification. The old backend used `POST` — we use the correct `PATCH`.

---

## Endpoint

```
PATCH /employers/:employerID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

Two valid shapes — handle both in the same endpoint:

**Profile update (no password change):**
```ts
{
  email?: string
  username?: string
  phoneNumber?: string
  role?: string   // one of: 'employee' | 'manager' | 'admin'
}
```

**Password change (all required together):**
```ts
{
  oldPassword: string   // current password for verification
  password: string      // new password, min 6 chars
  rePassword: string    // must match password
}
```

Return `400` if body is empty or passwords don't match.

---

## Business Logic

1. Validate body with Zod (use `.discriminatedUnion` or superRefine)
2. Fetch employer → `404` if not found
3. Check `employer.company_id === req.companyId` → `403` if mismatch
4. **If password change fields present:**
   - `bcrypt.compare(oldPassword, employer.password)` → `401 { error: 'Current password is incorrect' }` if fails
   - Hash new password: `bcrypt.hash(password, 12)`
   - Update password in DB
5. **If profile fields present:**
   - Build dynamic UPDATE for only provided fields
   - Update in DB
6. Return `200 { data: { message: 'Employer updated successfully' } }`

---

## Files to Edit

- `src/validators/employer.ts` — add `updateEmployerSchema`
- `src/services/employerService.ts` — add `updateEmployer(empId, companyId, data)`
- `src/controllers/employerController.ts` — add `updateEmployer` handler
- `src/routes/employers.ts` — add route

---

## Why (improvements over old code)

- Old endpoint used `POST` instead of `PATCH`
- Old code fetched the full employer including password hash for comparison but then returned the full object (risking leaking the hash)
- Old code allowed role to be set to any string — now validated against enum

---

## Tests to Write

File: `src/__tests__/employers.test.ts`

- [x] Profile update (email only) → 200
- [x] Password change with correct `oldPassword` → 200, new password works on login
- [x] Password change with wrong `oldPassword` → 401
- [x] Password change with mismatched `password`/`rePassword` → 400
- [x] Invalid `role` value → 400
- [x] Empty body → 400
- [x] Employer from different company → 403
- [x] Non-existent employerID → 404
