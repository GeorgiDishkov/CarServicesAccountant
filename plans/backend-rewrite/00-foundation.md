# Prompt: Foundation Setup

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.

---

## Task

Bootstrap the new Express + TypeScript backend from scratch. This is the foundation every other endpoint depends on. Do not implement any routes yet — only the scaffolding.

---

## What to Build

### 1. `package.json`
Dependencies:
- `express`, `pg`, `bcrypt`, `jsonwebtoken`, `cookie-parser`, `cors`, `dotenv`, `zod`, `pino`, `pino-http`

Dev dependencies:
- `typescript`, `ts-node`, `@types/*`, `jest`, `ts-jest`, `supertest`, `@types/supertest`

Scripts:
- `dev`: `ts-node src/server.ts`
- `build`: `tsc`
- `start`: `node dist/server.js`
- `test`: `jest --runInBand`

### 2. `tsconfig.json`
- `strict: true`
- `target: ES2022`
- `module: CommonJS`
- `outDir: dist`
- `rootDir: src`

### 3. `.env.example`
Required variables:
```
PORT=3005
DATABASE_URL=postgres://user:pass@localhost:5432/carservices
JWT_SECRET=changeme
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

App must throw and exit on startup if any of these are missing.

### 4. `src/db.ts`
- Export a `pg.Pool` instance (connection string from `DATABASE_URL`)
- Export `setCompanyContext(pool, companyId: string)` — executes `SET LOCAL app.company_id = $1`
- On startup, run a `SELECT 1` health check — log success or throw if DB unreachable

### 5. `src/helpers/response.ts`
Export these helpers (each takes `res: Response` and optional data/message):
```ts
ok(res, data)           // 200 { data }
created(res, data)      // 201 { data }
noContent(res)          // 204
badRequest(res, msg)    // 400 { error: msg }
unauthorized(res, msg)  // 401 { error: msg }
forbidden(res, msg)     // 403 { error: msg }
notFound(res, msg)      // 404 { error: msg }
conflict(res, msg)      // 409 { error: msg }
serverError(res, msg)   // 500 { error: msg }
```

### 6. `src/types/models.ts`
TypeScript interfaces matching DB schema:
- `Company`, `Employer`, `Car`, `Repair`, `Part`, `CashBox`

### 7. `src/types/express.d.ts`
Augment Express `Request`:
```ts
declare namespace Express {
  interface Request {
    user?: { id: string; role: string; companyId: string; type: 'employer' | 'company' }
  }
}
```

### 8. `src/server.ts`
- Load and validate env vars
- Create Express app
- Register middleware in order: pino-http logger, cors (from CORS_ORIGIN env), cookie-parser, express.json()
- Mount placeholder router at `/`
- Register global error handler as last middleware:
  ```ts
  (err, req, res, next) => res.status(500).json({ error: err.message ?? 'Internal server error' })
  ```
- DB health check before `app.listen`
- Export `app` for tests

### 9. `jest.config.ts`
- Use `ts-jest`
- `testEnvironment: 'node'`
- `runInBand: true` (tests share DB state)

---

## Why (improvements over old code)

- Old code had no env validation — missing vars caused silent failures deep in the app
- Old error handling was scattered try/catch with inconsistent response shapes
- Old code used `console.log` with no context; pino gives structured JSON logs with request context
- Old code had no tests at all

---

## Tests to Write

File: `src/__tests__/server.test.ts`

- [x] `GET /` returns 200 with API status message
- [x] Request with no routes returns 404 (not unhandled crash)
- [x] Response helper `ok()` returns `{ data }` with status 200
- [x] Response helper `badRequest()` returns `{ error }` with status 400
