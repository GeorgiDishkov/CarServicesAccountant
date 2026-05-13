# Prompt: GET /auth/protection

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the token refresh / session validation endpoint. The frontend calls this on app load and periodically to keep the session alive. It validates the current token and issues a fresh one with a new expiry.

---

## Endpoint

```
GET /auth/protection
Requires: valid JWT (cookie or x-authorization header)
Uses: extractUser middleware (already attached globally) + requireAuth guard
```

---

## Request Body

None.

---

## Business Logic

1. `requireAuth` middleware runs first — returns `401` if no valid token
2. Read `req.user` (set by `extractUser` middleware)
3. Based on `req.user.type`:
   - `'employer'`: fetch fresh employer data from `employers` table by `req.user.id`
   - `'company'`: fetch fresh company data from `companies` table by `req.user.id`
4. If record not found (deleted account): `401 { error: 'Account no longer exists' }`
5. Issue a new JWT with fresh 24h expiry (same payload as login)
6. Set new HttpOnly cookie `token`
7. Return `200`:

   **For employer:**
   ```ts
   {
     data: {
       type: 'employer'
       user: { id, username, email, phoneNumber, role, companyId }
       token: string
     }
   }
   ```

   **For company:**
   ```ts
   {
     data: {
       type: 'company'
       user: { id, username, email, role }
       token: string
     }
   }
   ```

Never return the password.

---

## Files to Edit

- `src/services/authService.ts` — add `refreshSession(userId, type)`
- `src/controllers/authController.ts` — add `protection` handler
- `src/routes/auth.ts` — add route with `requireAuth` middleware

---

## Why (improvements over old code)

- Old code renewed the token for a 7-day rolling window but this caused confusion — 24h is simpler and safer; frontend just calls this on each app boot
- Old code fetched stale data from the token payload without re-querying the DB — if the user's role changed, the old role would persist until re-login

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] Valid employer token → 200, new token in response and `Set-Cookie`
- [x] Valid company token → 200, correct `type: 'company'` in response
- [x] Expired token → 401
- [x] No token → 401
- [x] Returned token has a fresh expiry (later than the original)
- [x] Password not in response
