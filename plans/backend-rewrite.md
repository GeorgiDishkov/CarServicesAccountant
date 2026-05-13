# Backend Rewrite Plan

> **Stack:** Node.js + Express + TypeScript + PostgreSQL (same as old)  
> **Goal:** Cleaner architecture, proper error handling, consistent responses, full test coverage  
> **Legend:** Each section = one domain. Check boxes = done. Notes = why + what to test.

---

## 0. Foundation / Project Setup

- [ ] **0.1** Initialize new backend project with TypeScript, Express, pg/postgres driver
  - **Why:** Clean slate — no legacy config, proper tsconfig strict mode, ESM modules
  - **Test:** `npm run build` compiles without errors

- [ ] **0.2** Set up environment config (`dotenv`, `.env.example`)
  - **Why:** Old code had some values hardcoded or inconsistently loaded
  - **Test:** App fails to start if required env vars missing (validated on boot)

- [ ] **0.3** Set up database connection pool with health check on startup
  - **Why:** Old code silently failed if DB was unreachable
  - **Test:** Server logs connection success/failure; rejects requests if DB is down

- [ ] **0.4** Configure CORS, cookie-parser, JSON body parser middleware
  - **Why:** Same as old but with explicit allowed origins list from env
  - **Test:** OPTIONS preflight returns correct headers; wrong origin is rejected

- [ ] **0.5** Set up global error handler middleware (catch-all)
  - **Why:** Old code had scattered try/catch with inconsistent response shapes
  - **Test:** Any unhandled error returns `{ error: string, status: number }` shape

- [ ] **0.6** Set up structured logger (e.g. `pino` or `winston`)
  - **Why:** Old code used `console.log` with no context
  - **Test:** Each request logs method, path, status, duration

- [ ] **0.7** Set up Jest + Supertest for integration tests
  - **Why:** No tests existed in old backend
  - **Test:** Test runner executes and finds test files

- [ ] **0.8** Define shared response helpers (`ok()`, `created()`, `badRequest()`, `unauthorized()`, `notFound()`, `serverError()`)
  - **Why:** Old responses were inconsistent in shape across controllers
  - **Test:** Each helper returns correct HTTP status and JSON shape

---

## 1. Authentication (`/auth`)

### 1.1 POST `/auth/register/company` — Register new company

- [ ] **Implement route**
  - **Why:** Entry point for new companies into the system; also creates CashBox automatically
  - Fields: `email`, `username`, `password`, `rePassword`
  - Validate: email format, password match, unique email
  - Creates company record + cashbox in a DB transaction
  - Returns: company data + JWT token (cookie + response body)
  - **Test:**
    - [ ] Returns 201 with token on valid data
    - [ ] Returns 400 if passwords don't match
    - [ ] Returns 409 if email already registered
    - [ ] CashBox row is created for the company

### 1.2 POST `/auth/register` — Register new employee

- [ ] **Implement route**
  - **Why:** Companies add employees with specific roles; only company/admin should call this
  - Fields: `email`, `username`, `password`, `rePassword`, `phoneNumber`, `role`, `companyID`
  - Validate: role is one of allowed enum values, company exists
  - Returns: employer data + token
  - **Test:**
    - [ ] Returns 201 on valid data
    - [ ] Returns 400 on invalid role
    - [ ] Returns 404 if companyID not found
    - [ ] Returns 409 on duplicate email

### 1.3 POST `/auth/login` — Employee login

- [ ] **Implement route**
  - **Why:** Employees authenticate to access the system under their company
  - Fields: `email`, `password`
  - Returns: employer data + company info + token (HttpOnly cookie)
  - **Test:**
    - [ ] Returns 200 + cookie on valid credentials
    - [ ] Returns 401 on wrong password
    - [ ] Returns 404 on unknown email

### 1.4 POST `/auth/login/company` — Company/admin login

- [ ] **Implement route**
  - **Why:** Company owner logs in to manage employees and see company-wide data
  - Fields: `email`, `password`
  - Returns: company data + cashBoxId + employer list + token
  - **Test:**
    - [ ] Returns 200 + employer list on valid credentials
    - [ ] Returns 401 on wrong password
    - [ ] Returns 404 on unknown email

### 1.5 POST `/auth/logout` — Logout

- [ ] **Implement route**
  - **Why:** Clear HttpOnly cookie server-side (client can't do this)
  - Clears `token` cookie
  - Returns: 200 success message
  - **Test:**
    - [ ] Cookie is cleared in response
    - [ ] Returns 200

### 1.6 GET `/auth/protection` — Validate & refresh token

- [ ] **Implement route**
  - **Why:** Frontend calls this to keep session alive; old code did 7-day rolling renewal
  - Requires: valid JWT (cookie or `x-authorization` header)
  - Returns: renewed token + updated user data
  - **Test:**
    - [ ] Returns new token if old token valid
    - [ ] Returns 401 if token expired or invalid
    - [ ] Returned token has fresh expiry

---

## 2. Auth Middleware

### 2.1 `authMiddleware` — Extract & verify JWT

- [ ] **Implement middleware**
  - **Why:** Old middleware was "optional" (never blocked); new one should be explicit
  - Checks `cookie.token` then `x-authorization` header
  - Sets `req.user` on success; sets nothing on failure
  - **Test:**
    - [ ] `req.user` is set on valid token
    - [ ] `req.user` is undefined on missing/invalid token

### 2.2 `requireAuth` guard — Block unauthenticated

- [ ] **Implement middleware**
  - **Why:** All non-auth routes need protection; old `isAuth()` was inconsistently applied
  - Returns 401 if `req.user` is not set
  - **Test:**
    - [ ] Protected route returns 401 with no token
    - [ ] Protected route proceeds with valid token

### 2.3 `requireCompanyHeader` guard — Validate `x-company-id`

- [ ] **Implement middleware**
  - **Why:** Old code assumed header was always present; missing header caused silent 500s
  - Returns 400 if `x-company-id` header is missing or not a valid UUID/integer
  - **Test:**
    - [ ] Returns 400 if header missing
    - [ ] Returns 400 if header is invalid format
    - [ ] Proceeds if header is valid

---

## 3. Cars (`/car`)

### 3.1 POST `/car` — Add new car

- [ ] **Implement route**
  - **Why:** Core business object; mechanics need to register vehicles
  - Fields: `buildDate`, `owner`, `carNumber`, `phoneNumber`, `carModel`, `carMark`
  - Optional: `carVIN`
  - Validate: `carNumber` unique per company
  - Returns: 201 + created car
  - **Test:**
    - [ ] Returns 201 on valid data
    - [ ] Returns 409 if `carNumber` already exists for company
    - [ ] Returns 400 if required fields missing
    - [ ] Car is scoped to correct `companyId`

### 3.2 GET `/car` — List all cars (paginated)

- [ ] **Implement route**
  - **Why:** Companies need to browse their vehicle history
  - Query params: `page` (default 1), `limit` (default 20)
  - Returns: `{ data, total, page, limit }`
  - **Test:**
    - [ ] Returns paginated list for correct company only
    - [ ] Pagination metadata is accurate
    - [ ] Returns empty array (not 404) when no cars

### 3.3 GET `/car/:carID` — Get single car

- [ ] **Implement route**
  - **Why:** View full details for a specific vehicle
  - Returns: car object
  - **Test:**
    - [ ] Returns car for valid ID
    - [ ] Returns 404 if not found
    - [ ] Returns 403 if car belongs to different company

### 3.4 GET `/car/:mark/:model` — Search by mark & model

- [ ] **Implement route**
  - **Why:** Quick lookup to see all cars of a specific make/model (e.g. all BMW 320i)
  - Returns: array of matching cars
  - **Test:**
    - [ ] Returns correct cars for mark+model combo
    - [ ] Returns empty array if no matches (not 404)
    - [ ] Results scoped to company

### 3.5 PATCH `/car/:carID` — Update car

- [ ] **Implement route** (change from old `POST /car/update/:carID` to proper `PATCH`)
  - **Why:** RESTful method; old used POST which is semantically wrong
  - Accepts any subset of car fields
  - Returns: updated car object
  - **Test:**
    - [ ] Partial update only changes provided fields
    - [ ] Returns 404 if car not found
    - [ ] Returns 409 if new `carNumber` conflicts

### 3.6 DELETE `/car/:carID` — Delete car

- [ ] **Implement route**
  - **Why:** Remove vehicle from company records
  - Returns: 204 No Content
  - **Test:**
    - [ ] Returns 204 on success
    - [ ] Returns 404 if not found
    - [ ] Car is removed from DB

---

## 4. Repairs (`/repair`)

### 4.1 POST `/repair/:carID` — Create repair

- [ ] **Implement route**
  - **Why:** Core business action; repair job linked to a car
  - Fields: `service[]`, `parts[]`, `priceForLabor`, `note`, `createDate`, `endDate`, `finished`, `paid`, `worker`
  - Creates repair + parts in a single DB transaction
  - Returns: 201 + repair with parts
  - **Test:**
    - [ ] Returns 201 with repair + parts
    - [ ] Returns 404 if `carID` not found
    - [ ] Parts and repair are created atomically (transaction rollback on failure)
    - [ ] `companyHoldRepairs` flag is stored correctly

### 4.2 GET `/repair` — List all repairs (paginated)

- [ ] **Implement route**
  - **Why:** Company overview of all repair jobs
  - Query params: `page`, `limit`
  - Returns: `{ repairs, total, page, totalPages }`
  - **Test:**
    - [ ] Returns paginated results scoped to company
    - [ ] Pagination metadata correct

### 4.3 GET `/repair/:repairID` — Get single repair with parts

- [ ] **Implement route**
  - **Why:** View full repair details including all parts used
  - Returns: repair object + associated parts array
  - **Test:**
    - [ ] Returns repair + parts
    - [ ] Returns 404 if not found
    - [ ] Parts array is empty (not null) if no parts

### 4.4 PATCH `/repair/:repairID` — Update repair

- [ ] **Implement route** (old used `PATCH` — keep it)
  - **Why:** Edit repair details; parts are replaced atomically (delete old, insert new)
  - Accepts partial fields; if `parts` provided, deletes old parts and inserts new in transaction
  - Returns: updated repair
  - **Test:**
    - [ ] Non-parts fields update correctly
    - [ ] Parts replacement is atomic
    - [ ] Returns 404 if repair not found

### 4.5 POST `/repair/finished/:repairID` — Mark finished/paid

- [ ] **Implement route**
  - **Why:** Dedicated endpoint for marking completion — keeps update logic separate
  - Fields: `endDate`, `finished`, `paid`
  - Returns: updated repair
  - **Test:**
    - [ ] Sets finished + paid flags correctly
    - [ ] Returns 404 if not found
    - [ ] `endDate` is stored

### 4.6 DELETE `/repair/:repairID` — Delete repair

- [ ] **Implement route**
  - **Why:** Remove repair record; should cascade delete parts
  - Returns: 204 No Content
  - **Test:**
    - [ ] Returns 204 on success
    - [ ] Associated parts are also deleted (cascade)
    - [ ] Returns 404 if not found

---

## 5. Batch Repairs (`/repairs`)

### 5.1 POST `/repairs/updates` — Batch update multiple repairs

- [ ] **Implement route**
  - **Why:** UI allows selecting multiple repairs and updating them together (e.g. mark all paid)
  - Body: `Array<{ id, ...updateFields }>`
  - Runs all updates in a single transaction
  - Returns: 200 success
  - **Test:**
    - [ ] All repairs updated in one transaction
    - [ ] If one update fails, all roll back
    - [ ] Returns 400 if array is empty or malformed

---

## 6. Employers (`/employers`)

### 6.1 GET `/employers` — List all employers (paginated)

- [ ] **Implement route**
  - **Why:** Company admin needs to see all staff
  - Returns: paginated list, password field excluded
  - **Test:**
    - [ ] Passwords never appear in response
    - [ ] Scoped to correct company

### 6.2 GET `/employers/:empId` — Get single employer

- [ ] **Implement route**
  - **Why:** View individual employee profile
  - Returns: employer object without password
  - **Test:**
    - [ ] Returns 404 if not found
    - [ ] Password not in response

### 6.3 PATCH `/employers/:employerID` — Update employer

- [ ] **Implement route** (old used `POST` — change to `PATCH`)
  - **Why:** RESTful method; password change requires `oldPassword` verification
  - Fields: `email`, `username`, `phoneNumber`, `role`
  - Password change: also requires `oldPassword` + `password`
  - Returns: 200 success
  - **Test:**
    - [ ] Non-password fields update correctly
    - [ ] Password change succeeds with correct `oldPassword`
    - [ ] Password change fails with wrong `oldPassword` (401)
    - [ ] Passwords are hashed in DB (never stored plain)

### 6.4 DELETE `/employers/:employerID` — Delete employer

- [ ] **Implement route**
  - **Why:** Remove employee from company
  - Returns: 204 No Content
  - **Test:**
    - [ ] Returns 204 on success
    - [ ] Returns 404 if not found

---

## 7. Cashbox (`/cashbox`)

### 7.1 GET `/cashbox/:id` — Get cashbox data

- [ ] **Implement route**
  - **Why:** Financial dashboard; shows revenue, costs, profit for the company
  - Returns: `{ totalAmount, totalForMonth, additionalCosts, employersSalary, profit, cost }`
  - **Test:**
    - [ ] Returns cashbox for correct company
    - [ ] Returns 404 if cashbox not found

### 7.2 PATCH `/cashbox/:id` — Update cashbox

- [ ] **Implement route** (old used `POST` — change to `PATCH`)
  - **Why:** Admin adjusts financial figures (e.g. additional costs, salaries)
  - Accepts partial update of any cashbox fields
  - Returns: updated cashbox object
  - **Test:**
    - [ ] Partial update works correctly
    - [ ] Returns 404 if not found
    - [ ] Only company's own cashbox can be updated

---

## 8. Multi-Tenancy / Row-Level Security

- [ ] **8.1** Implement `setCompanyContext(companyId)` DB helper
  - **Why:** Old code used PostgreSQL RLS via `SET LOCAL app.company_id`; must be consistent
  - **Test:** Queries only return rows matching the set company ID

- [ ] **8.2** Verify all DB queries include company scope (no cross-tenant leaks)
  - **Why:** Critical security requirement — one company must never see another's data
  - **Test:** Attempt to fetch resource from company A while authenticated as company B → 403 or 404

---

## 9. Validation Layer

- [ ] **9.1** Add request body validation with `zod` (or `joi`)
  - **Why:** Old code did manual checks inconsistently; some endpoints had no validation
  - Validate every request body and query param before hitting service layer
  - **Test:**
    - [ ] Invalid body returns 400 with field-level error messages
    - [ ] Valid body passes through to handler

---

## 10. Final QA Checklist

- [ ] All endpoints return consistent JSON shape `{ data }` or `{ error }`
- [ ] No endpoint leaks stack traces or internal error details to client
- [ ] All passwords are bcrypt-hashed (never plain text in DB)
- [ ] JWT secret is loaded from env (not hardcoded)
- [ ] HttpOnly + Secure cookies in production
- [ ] All DB queries use parameterized statements (no SQL injection risk)
- [ ] `x-company-id` validated on every non-auth route
- [ ] Integration tests cover at least happy path + main error cases for every endpoint
- [ ] Build passes with TypeScript strict mode

---

## Progress Tracker

| Domain | Routes | Implemented | Tested |
|--------|--------|-------------|--------|
| Foundation | 8 tasks | 0 | 0 |
| Auth | 6 routes | 0 | 0 |
| Auth Middleware | 3 middlewares | 0 | 0 |
| Cars | 6 routes | 0 | 0 |
| Repairs | 6 routes | 0 | 0 |
| Batch Repairs | 1 route | 0 | 0 |
| Employers | 4 routes | 0 | 0 |
| Cashbox | 2 routes | 0 | 0 |
| Multi-tenancy | 2 tasks | 0 | 0 |
| Validation | 1 task | 0 | 0 |
| Final QA | 9 checks | 0 | 0 |
| **TOTAL** | **48** | **0** | **0** |
