# Shared Project Context

> Include this context at the top of every prompt you send to an AI.

---

## Tech Stack

- **Runtime:** Node.js with TypeScript (strict mode)
- **Framework:** Express.js
- **Database:** PostgreSQL (via `pg` pool — no ORM)
- **Auth:** JWT stored in HttpOnly cookie; fallback to `x-authorization` header (Bearer token)
- **Validation:** Zod (for all request bodies and query params)
- **Testing:** Jest + Supertest (integration tests, real DB)
- **Logger:** pino

---

## Folder Structure

```
src/
  server.ts           # Express app setup, middleware registration, route mounting
  db.ts               # pg Pool export + setCompanyContext(companyId) helper
  middleware/
    auth.ts           # extractUser — reads JWT, sets req.user (never throws)
    requireAuth.ts    # guard — 401 if req.user not set
    requireCompany.ts # guard — 400 if x-company-id header missing/invalid
  routes/
    auth.ts
    car.ts
    repair.ts
    repairs.ts
    employers.ts
    cashbox.ts
  controllers/
    authController.ts
    carController.ts
    repairController.ts
    repairsController.ts
    employerController.ts
    cashboxController.ts
  services/
    authService.ts
    carService.ts
    repairService.ts
    employerService.ts
    cashboxService.ts
  validators/
    auth.ts
    car.ts
    repair.ts
    employer.ts
    cashbox.ts
  helpers/
    response.ts       # ok(), created(), badRequest(), unauthorized(), notFound(), serverError()
  types/
    express.d.ts      # augment req.user
    models.ts         # Company, Employer, Car, Repair, Part, CashBox interfaces
```

---

## Conventions

- Controllers call services; services call DB directly (no repositories layer)
- Every controller is wrapped in try/catch — errors passed to `next(err)`
- Global error handler in `server.ts` formats all errors as `{ error: string }`
- **All DB queries scope data by `companyId`** via explicit `WHERE company_id = $X` clauses (primary defense). `setCompanyContext()` helper in `db.ts` is available for optional row-level security inside transactions, but is NOT required — every query must still include the explicit filter.
- Response shape: success → `{ data: T }`, error → `{ error: string }`
- Passwords hashed with `bcrypt` (rounds: 12)
- JWT expiry: 24 hours; rolling renewal on `/auth/protection`
- All routes (except `/auth/*`) use `requireAuth` + `requireCompany` middleware
- `x-company-id` header carries the company UUID on every non-auth request

---

## Database Tables (PostgreSQL)

```sql
companies     (id, username, email, password, role, created_at, updated_at)
employers     (id, company_id, username, email, password, phone_number, role, created_at, updated_at)
cars          (id, company_id, owner, car_number, phone_number, car_model, car_mark, car_vin, build_date, created_at, updated_at)
repairs       (id, company_id, worker_id, car_id, service TEXT[], price_for_labor, note, end_date, create_date, finished, paid, company_hold_repairs, created_at, updated_at)
parts         (id, company_id, repair_id, part_name, service_price, client_price)
cash_boxes    (id, company_id, total_amount, total_for_month, additional_costs, employers_salary, profit, cost, created_at, updated_at)
```

---

## Status

- [ ] Implemented
- [ ] Tests passing
