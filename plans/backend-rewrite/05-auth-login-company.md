# Prompt: POST /auth/login/company

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the company/admin login endpoint. The company owner authenticates and receives their JWT plus a list of all their employees and the cashbox ID for their dashboard.

---

## Endpoint

```
POST /auth/login/company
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
2. Look up company by `email` in `companies` table → `404 { error: 'Account not found' }` if not found
3. Compare password with `bcrypt.compare` → `401 { error: 'Invalid credentials' }` if no match
4. Sign JWT:
   ```ts
   { id: company.id, role: 'company', companyId: company.id, type: 'company' }
   // expires: '24h'
   ```
5. Fetch employers: `SELECT id, username, email, phone_number, role FROM employers WHERE company_id = $1` (no passwords)
6. Fetch cashbox ID: `SELECT id FROM cash_boxes WHERE company_id = $1`
7. Set HttpOnly cookie `token`
8. Return `200`:
   ```ts
   {
     data: {
       company: {
         id: string
         username: string
         email: string
         role: string
       }
       cashBoxId: string
       employers: Array<{
         id: string
         username: string
         email: string
         phoneNumber: string
         role: string
       }>
       token: string
     }
   }
   ```

Never return any password field.

---

## Files to Edit

- `src/services/authService.ts` — add `loginCompany(email, password)`
- `src/controllers/authController.ts` — add `loginCompany` handler
- `src/routes/auth.ts` — add route

---

## Why (improvements over old code)

- Old code sometimes returned employer passwords in the employer list if the SELECT wasn't careful
- Old code didn't always return cashBoxId on login — frontend had to make an extra call

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] Valid credentials → 200 with token, employers array, cashBoxId
- [x] Unknown email → 404
- [x] Wrong password → 401
- [x] Employers list contains no password fields
- [x] `cashBoxId` is present and matches the company's cashbox
