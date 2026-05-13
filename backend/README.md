# Car Services Backend

Express + TypeScript + PostgreSQL API. Rewrite of the original backend with:

- Zod validation on every endpoint
- Consistent `{ data }` / `{ error }` response shape
- Transactional DB writes for compound operations (company + cashbox, repair + parts)
- pino structured logging
- Jest + Supertest integration tests (DB mocked)

---

## Quick start

```bash
# 1. Install
npm install

# 2. Create .env
cp .env.example .env
# Then edit .env with your real values:
#   DATABASE_URL — your Postgres connection string (Neon, local, etc.)
#   JWT_SECRET   — any long random string
#   CORS_ORIGIN  — frontend origin (e.g. http://localhost:3000)

# 3. Ensure DB schema exists
#    Run old/Backend/scripts/schema_monolithic.sql against your DB.
#    (The new backend reuses the existing schema.)

# 4. Run
npm run dev    # ts-node-dev with hot reload
npm run build  # compile to dist/
npm start      # node dist/server.js
npm test       # jest with mocked DB
```

---

## Phase 1 smoke test (manual, with curl)

After `npm run dev` is running and your DB is reachable:

```bash
# 1. Register a new company → expect 201 + cookies.txt populated
curl -i -X POST http://localhost:3005/auth/register/company \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@test.com","username":"acme","password":"pass1234","rePassword":"pass1234"}' \
  -c cookies.txt

# 2. Hit a protected refresh endpoint with the cookie → expect 200
curl -i http://localhost:3005/auth/protection -b cookies.txt

# 3. Log out → expect 200 + cookie cleared
curl -i -X POST http://localhost:3005/auth/logout -b cookies.txt -c cookies.txt

# 4. Log in as that company → expect 200 with employers list (empty) + cashBoxId
curl -i -X POST http://localhost:3005/auth/login/company \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@test.com","password":"pass1234"}' \
  -c cookies.txt

# 5. Register an employee for that company. Take the company id from step 4's response.
curl -i -X POST http://localhost:3005/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"bob@test.com","username":"bob","password":"pass1234","rePassword":"pass1234","phoneNumber":"0888123456","role":"employee","companyID":"<COMPANY_ID>"}'

# 6. Log in as the employee → expect 200 with employer + company in body
curl -i -X POST http://localhost:3005/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"bob@test.com","password":"pass1234"}' \
  -c cookies.txt
```

All six endpoints should respond with the documented shape. The `Set-Cookie` header on register/login should be `HttpOnly` and (in prod) `Secure; SameSite=Strict`.

---

## Layout

```
src/
  config/env.ts          — load + validate env vars (fail fast on startup)
  db.ts                  — pg Pool + setCompanyContext() + healthCheck()
  logger.ts              — pino, silent in tests, pretty in dev
  helpers/
    response.ts          — ok/created/badRequest/... (response shape)
    jwt.ts               — signAuthToken, setAuthCookie, clearAuthCookie
  middleware/
    auth.ts              — extractUser (permissive)
    requireAuth.ts       — 401 if req.user not set
    requireCompany.ts    — 400 if x-company-id missing/invalid; sets req.companyId
  validators/auth.ts     — Zod schemas (registerCompany, registerEmployee, login)
  services/authService.ts — DB queries, password hashing, transactional create
  controllers/authController.ts — route handlers
  routes/auth.ts         — /auth/* router
  types/
    models.ts            — TS interfaces (Company, Employer, Car, Repair, …)
    express.d.ts         — augment Request with user + companyId
  __tests__/             — jest+supertest, db mocked at the pool level
```

---

## Status

- [x] Phase 1: foundation + auth (29 tests passing)
- [ ] Phase 2: integration smoke (frontend auth)
- [ ] Phase 3: cars, repairs, employers, cashbox endpoints
