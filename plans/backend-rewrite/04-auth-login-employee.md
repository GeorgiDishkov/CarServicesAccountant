# Prompt: POST /auth/login

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the employee login endpoint. Employees authenticate with email + password and receive a JWT in an HttpOnly cookie plus the response body.

---

## Endpoint

```
POST /auth/login
No auth required (public route)
```

---

## Request Body (validate with Zod)

```ts
{
  email: string     // required
  password: string  // required
}
```

---

## Business Logic

1. Validate body with Zod
2. Look up employer by `email` in `employers` table → `404 { error: 'Account not found' }` if not found
3. Compare `password` with stored hash using `bcrypt.compare` → `401 { error: 'Invalid credentials' }` if no match
4. Sign JWT:
   ```ts
   { id: employer.id, role: employer.role, companyId: employer.company_id, type: 'employer' }
   // expires: '24h'
   ```
5. Fetch company info: `SELECT id, username, email FROM companies WHERE id = employer.company_id`
6. Set HttpOnly cookie `token` (same settings as registration)
7. Return `200`:
   ```ts
   {
     data: {
       employer: {
         id: string
         username: string
         email: string
         phoneNumber: string
         role: string
         companyId: string
       }
       company: {
         id: string
         username: string
         email: string
       }
       token: string
     }
   }
   ```

Never return any password field.

---

## Files to Edit

- `src/validators/auth.ts` — add `loginSchema`
- `src/services/authService.ts` — add `loginEmployee(email, password)`
- `src/controllers/authController.ts` — add `loginEmployee` handler
- `src/routes/auth.ts` — add route

---

## Why (improvements over old code)

- Old code returned a generic error for both "not found" and "wrong password" — good for security but hard to debug in dev; new code returns distinct errors but can be made uniform in production via env flag if needed
- Old code inconsistently fetched company data in some login paths

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] Valid credentials → 200, token in body and `Set-Cookie` header
- [x] Unknown email → 404
- [x] Wrong password → 401
- [x] Response includes employer + company data
- [x] Password not in response
