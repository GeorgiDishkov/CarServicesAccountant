# Prompt: POST /repair/:carID

> **Status**
> - [x] Implemented
> - [x] Tests passing

---

## Context

See [_context.md](./_context.md) for full stack, folder structure, and conventions.
Foundation (00) and Middleware (01) must be completed first.

---

## Task

Implement the create repair endpoint. This is the core business action — a repair job is created and linked to a specific car. Parts are inserted atomically in the same DB transaction.

---

## Endpoint

```
POST /repair/:carID
Requires: requireAuth + requireCompany middleware
Header: x-company-id
```

---

## Path Params

```ts
carID: string  // the car this repair belongs to
```

---

## Request Body (validate with Zod)

```ts
{
  service: string[]         // list of service descriptions, required, min 1 item
  parts: Array<{
    partName: string        // required
    servicePrice: number    // cost to the shop, required
    clientPrice: number     // price charged to client, required
  }>                        // can be empty array
  priceForLabor: number     // required
  note?: string             // optional
  createDate: string        // ISO date, required
  endDate?: string          // ISO date, optional (not finished yet)
  finished: boolean         // required
  paid: boolean             // required
  companyHoldRepairs: boolean // required — whether company absorbs the cost
  worker: string            // employer ID or name, required
}
```

---

## Business Logic

1. Validate body with Zod
2. Verify car exists and belongs to company:
   ```sql
   SELECT id FROM cars WHERE id = $1 AND company_id = $2
   ```
   → `404 { error: 'Car not found' }` if not found
3. **In a single DB transaction:**
   a. Insert repair:
      ```sql
      INSERT INTO repairs
        (company_id, worker_id, car_id, service, price_for_labor, note, create_date, end_date, finished, paid, company_hold_repairs)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
      ```
   b. If `parts.length > 0`, insert all parts in one batch:
      ```sql
      INSERT INTO parts (company_id, repair_id, part_name, service_price, client_price)
      VALUES ($1,$2,$3,$4,$5), ($1,$2,$6,$7,$8), ...
      RETURNING *
      ```
4. Return `201`:
   ```ts
   {
     data: {
       repair: { ...repairFields (camelCase) },
       parts: [ ...partFields (camelCase) ]
     }
   }
   ```

---

## Files to Create / Edit

- `src/validators/repair.ts` — add `createRepairSchema`
- `src/services/repairService.ts` — add `createRepair(companyId, carId, data)`
- `src/controllers/repairController.ts` — add `createRepair` handler
- `src/routes/repair.ts` — wire up route
- `src/server.ts` — mount repair router at `/repair`

---

## Why (improvements over old code)

- Old code inserted repair then parts in separate queries — no transaction, so a crash between them left orphaned repairs with no parts
- Old code didn't verify car ownership before creating the repair

---

## Tests to Write

File: `src/__tests__/repair.test.ts`

- [x] Valid body → 201 with repair + parts
- [x] Empty `parts` array → 201 with `parts: []`
- [x] Non-existent `carID` → 404
- [x] Car from different company → 404 (not 403 — don't leak existence)
- [x] Repair and parts are created atomically (simulate part insert failure → repair also not created)
- [x] `companyId` on repair matches header
