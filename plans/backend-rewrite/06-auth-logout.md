# Prompt: POST /auth/logout

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the logout endpoint. Because the JWT lives in an HttpOnly cookie, only the server can clear it. This endpoint does exactly that.

---

## Endpoint

```
POST /auth/logout
No auth required (anyone can call it — harmless if already logged out)
```

---

## Request Body

None.

---

## Business Logic

1. Clear the `token` cookie:
   ```ts
   res.clearCookie('token', {
     httpOnly: true,
     secure: process.env.NODE_ENV === 'production',
     sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
   })
   ```
2. Return `200`:
   ```ts
   { data: { message: 'Signed out successfully' } }
   ```

No DB interaction needed.

---

## Files to Edit

- `src/controllers/authController.ts` — add `logout` handler
- `src/routes/auth.ts` — add route

---

## Why (improvements over old code)

- Old code cleared the cookie but the `sameSite` / `secure` flags were sometimes inconsistent with how the cookie was set, causing the browser to ignore the clear
- Cookie clear options must exactly match the options used when setting the cookie

---

## Tests to Write

File: `src/__tests__/auth.test.ts`

- [x] Returns 200 with success message
- [x] Response `Set-Cookie` header clears the `token` cookie (value empty, `Max-Age=0` or `Expires` in past)
- [x] Calling the endpoint without a cookie still returns 200 (idempotent)
