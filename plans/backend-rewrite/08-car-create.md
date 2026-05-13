# Prompt: POST /car

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the create car endpoint. Mechanics register vehicles when they come in for service. Car numbers must be unique per company.

---

## Endpoint

```
POST /car
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Request Body (validate with Zod)

```ts
{
  owner: string       // required, min 2 chars
  carNumber: string   // required — the license plate
  phoneNumber: string // required
  carModel: string    // required — e.g. "320i"
  carMark: string     // required — e.g. "BMW"
  buildDate: string   // required — ISO date string or YYYY-MM-DD
  carVIN?: string     // optional
}
```

---

## Business Logic

1. Validate body with Zod
2. Read `companyId` from `req.companyId` (set by `requireCompany` middleware)
3. Check `carNumber` uniqueness for this company:
   ```sql
   SELECT id FROM cars WHERE car_number = $1 AND company_id = $2
   ```
   → `409 { error: 'A car with this plate number already exists' }` if found
4. Insert into `cars`:
   ```sql
   INSERT INTO cars (company_id, owner, car_number, phone_number, car_model, car_mark, build_date, car_vin)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
   RETURNING *
   ```
5. Return `201 { data: car }`

Map DB snake_case columns to camelCase in response:
```ts
{
  id, companyId, owner, carNumber, phoneNumber, carModel, carMark, buildDate, carVIN, createdAt, updatedAt
}
```

---

## Files to Create / Edit

- `src/validators/car.ts` — add `createCarSchema`
- `src/services/carService.ts` — add `createCar(companyId, data)`
- `src/controllers/carController.ts` — add `createCar` handler
- `src/routes/car.ts` — wire up route with middleware
- `src/server.ts` — mount car router at `/car`

---

## Why (improvements over old code)

- Old code checked uniqueness after insert (catching DB error) rather than before — confusing error messages
- Old code did not consistently map snake_case → camelCase in responses

---

## Tests to Write

File: `src/__tests__/car.test.ts`

- [x] Valid body → 201 with car object (camelCase keys)
- [x] Missing `carMark` → 400 Zod error
- [x] Duplicate `carNumber` for same company → 409
- [x] Same `carNumber` for different company → 201 (allowed)
- [x] `companyId` in response matches `x-company-id` header
- [x] Request with no auth → 401
- [x] Request with no `x-company-id` header → 400
