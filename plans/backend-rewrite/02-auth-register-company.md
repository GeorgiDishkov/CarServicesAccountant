# Prompt: POST /auth/register/company

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the company registration endpoint. This is the entry point for new businesses into the system. It must create the company record and a linked CashBox row atomically in one DB transaction, then return a JWT.

---

## Endpoint

```
POST /auth/register/company
No auth required (public route)
```

---

## Request Body (validate with Zod)

```ts
{
  email: string       // valid email format, required
  username: string    // min 2 chars, required
  password: string    // min 6 chars, required
  rePassword: string  // must equal password, required
}
```

Return `400` with field-level Zod errors if validation fails.

---

## Business Logic

1. Validate body with Zod schema
2. Check if `email` already exists in `companies` table → `409 { error: 'Email already registered' }`
3. Hash password with `bcrypt` (rounds: 12)
4. **In a single DB transaction:**
   - Insert row into `companies` (username, email, hashed password, role = `'company'`)
   - Insert row into `cash_boxes` (company_id = new company id, all amounts = 0)
5. Sign JWT:
   ```ts
   { id: company.id, role: 'company', companyId: company.id, type: 'company' }
   // expires: '24h'
   ```
6. Set HttpOnly cookie named `token`:
   - `httpOnly: true`
   - `secure: process.env.NODE_ENV === 'production'`
   - `sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'`
   - `maxAge: 24 * 60 * 60 * 1000`
7. Return `201`:
   ```ts
   {
     data: {
       id: string
       username: string
       email: string
       role: string
       token: string   // also in cookie
     }
   }
   ```

Never return the password in any response.

---

## Files to Create / Edit

- `src/validators/auth.ts` — add `registerCompanySchema`
- `src/services/authService.ts` — add `registerCompany(data)`
- `src/controllers/authController.ts` — add `registerCompany` handler
- `src/routes/auth.ts` — wire up route
- `src/server.ts` — mount auth router at `/auth`

---

## Why (improvements over old code)

- Old code ran two separate INSERT queries (company + cashbox) without a transaction — a crash between them left orphaned companies with no cashbox
- Old code had no Zod validation — password mismatch check was a manual if-statement
- Old code returned the hashed password in some responses

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] `POST /auth/register/company` with valid data → 201, has `token` in body and `Set-Cookie` header
- [x] `POST /auth/register/company` with mismatched passwords → 400
- [x] `POST /auth/register/company` with invalid email → 400
- [x] `POST /auth/register/company` with duplicate email → 409
- [x] After registration, `cash_boxes` row exists for the new company
- [x] Password is NOT present in response body
