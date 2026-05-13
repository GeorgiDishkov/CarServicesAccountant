# Prompt: POST /auth/register

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00), Middleware (01), and Company Registration (02) must be completed first.

---

## Task

Implement the employee registration endpoint. A company admin calls this to add a new employee to their company. The employee is tied to the company via `companyId`.

---

## Endpoint

```
POST /auth/register
No auth required (company calls this with companyId in body)
```

---

## Request Body (validate with Zod)

```ts
{
  email: string        // valid email, required
  username: string     // min 2 chars, required
  password: string     // min 6 chars, required
  rePassword: string   // must equal password, required
  phoneNumber: string  // required
  role: string         // must be one of: 'employee' | 'manager' | 'admin'
  companyID: string    // UUID or integer string, required
}
```

Return `400` with field-level Zod errors if validation fails.

---

## Business Logic

1. Validate body with Zod
2. Verify `companyID` exists in `companies` table → `404 { error: 'Company not found' }` if not
3. Check if `email` already exists in `employers` table → `409 { error: 'Email already registered' }`
4. Hash password with `bcrypt` (rounds: 12)
5. Insert into `employers` (company_id, username, email, hashed password, phone_number, role)
6. Sign JWT:
   ```ts
   { id: employer.id, role: employer.role, companyId: employer.company_id, type: 'employer' }
   // expires: '24h'
   ```
7. Set HttpOnly cookie `token` (same settings as company registration)
8. Return `201`:
   ```ts
   {
     data: {
       id: string
       username: string
       email: string
       phoneNumber: string
       role: string
       companyId: string
       token: string
     }
   }
   ```

Never return the password in any response.

---

## Files to Edit

- `src/validators/auth.ts` — add `registerEmployeeSchema`
- `src/services/authService.ts` — add `registerEmployee(data)`
- `src/controllers/authController.ts` — add `registerEmployee` handler
- `src/routes/auth.ts` — add route

---

## Why (improvements over old code)

- Old code had no role enum validation — any string could be inserted as role
- Old code did not verify the `companyID` exists before inserting, which could create orphaned employees

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] Valid registration → 201 with token
- [x] Mismatched passwords → 400
- [x] Invalid role value → 400
- [x] Non-existent `companyID` → 404
- [x] Duplicate email → 409
- [x] Password not in response
