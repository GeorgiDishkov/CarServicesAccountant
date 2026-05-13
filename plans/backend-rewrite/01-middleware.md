# Prompt: Auth Middleware Stack

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00-foundation.md) must be completed first.

---

## Task

Build the three middleware functions that protect every non-auth route. These run on every request and must be correct before any route can be implemented.

---

## What to Build

### 1. `src/middleware/auth.ts` — Extract & verify JWT

```ts
// extractUser middleware
// Reads token from: req.cookies.token OR req.headers['x-authorization'] (strip "Bearer ")
// If token found and valid: set req.user = decoded payload
// If token missing or invalid: do nothing (req.user stays undefined)
// NEVER throw or call next(err) — this middleware is always permissive
```

JWT payload shape to decode and set on `req.user`:
```ts
{
  id: string
  role: string
  companyId: string
  type: 'employer' | 'company'
}
```

Use `jsonwebtoken.verify(token, process.env.JWT_SECRET)`.

### 2. `src/middleware/requireAuth.ts` — Block unauthenticated requests

```ts
// If req.user is set: call next()
// If req.user is not set: return 401 { error: 'Authentication required' }
```

### 3. `src/middleware/requireCompany.ts` — Validate x-company-id header

```ts
// Read req.headers['x-company-id']
// If missing: return 400 { error: 'x-company-id header is required' }
// If present but not a non-empty string (trim check): return 400 { error: 'x-company-id is invalid' }
// If valid: set req.companyId = value and call next()
```

Also augment `Express.Request` in `src/types/express.d.ts`:
```ts
companyId?: string
```

### 4. `src/server.ts` — Register middleware globally

- Register `extractUser` as global middleware (runs on every request)
- Do NOT register `requireAuth` or `requireCompany` globally — they are applied per-router

---

## Why (improvements over old code)

- Old `authMiddleware` set `req.employer` inconsistently and never blocked anything — callers had to remember to check
- Old `isAuth()` / `isGuest()` guards were imported and called manually inside each controller — easy to forget
- Old code had no validation on `x-company-id` — missing header caused a crash deep in the DB layer

---

## Tests to Write

File: `src/__tests__/middleware.test.ts`

**extractUser:**
- [x] Sets `req.user` when a valid JWT is in cookie
- [x] Sets `req.user` when a valid JWT is in `x-authorization` header (with "Bearer " prefix)
- [x] Does NOT set `req.user` when token is expired
- [x] Does NOT set `req.user` when token is missing
- [x] Does NOT set `req.user` when token is malformed

**requireAuth:**
- [x] Calls `next()` when `req.user` is set
- [x] Returns 401 when `req.user` is undefined

**requireCompany:**
- [x] Calls `next()` and sets `req.companyId` when header is valid
- [x] Returns 400 when `x-company-id` header is missing
- [x] Returns 400 when `x-company-id` header is an empty string
