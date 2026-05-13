# Backend Rewrite — Prompt Files Index

Each file is a self-contained AI prompt. Copy the contents of `_context.md` + the specific file into any AI to generate that endpoint.

---

## How to Use

1. Open `_context.md` — this is the shared project context
2. Open the prompt file for the endpoint you want to build
3. Paste both into your AI of choice
4. Review the generated code, then check off the boxes in the prompt file

---

## File Index

> **Progress:** All 27 prompts implemented and tested at `D:\CarServicesAccountant\backend\` (117 tests passing). See [../../BUILD_STATUS.md](../../BUILD_STATUS.md).

| # | File | Endpoint | Status |
|---|------|----------|--------|
| 00 | [00-foundation.md](./00-foundation.md) | Project bootstrap (no routes) | ✅ Done |
| 01 | [01-middleware.md](./01-middleware.md) | Auth middleware stack (3 middlewares) | ✅ Done |
| 02 | [02-auth-register-company.md](./02-auth-register-company.md) | `POST /auth/register/company` | ✅ Done |
| 03 | [03-auth-register-employee.md](./03-auth-register-employee.md) | `POST /auth/register` | ✅ Done |
| 04 | [04-auth-login-employee.md](./04-auth-login-employee.md) | `POST /auth/login` | ✅ Done |
| 05 | [05-auth-login-company.md](./05-auth-login-company.md) | `POST /auth/login/company` | ✅ Done |
| 06 | [06-auth-logout.md](./06-auth-logout.md) | `POST /auth/logout` | ✅ Done |
| 07 | [07-auth-protection.md](./07-auth-protection.md) | `GET /auth/protection` | ✅ Done |
| 08 | [08-car-create.md](./08-car-create.md) | `POST /car` | ✅ Done |
| 09 | [09-car-list.md](./09-car-list.md) | `GET /car` | ✅ Done |
| 10 | [10-car-get-one.md](./10-car-get-one.md) | `GET /car/:carID` | ✅ Done |
| 11 | [11-car-search.md](./11-car-search.md) | `GET /car/search/:mark/:model` | ✅ Done |
| 12 | [12-car-update.md](./12-car-update.md) | `PATCH /car/:carID` | ✅ Done |
| 13 | [13-car-delete.md](./13-car-delete.md) | `DELETE /car/:carID` | ✅ Done |
| 14 | [14-repair-create.md](./14-repair-create.md) | `POST /repair/:carID` | ✅ Done |
| 15 | [15-repair-list.md](./15-repair-list.md) | `GET /repair` | ✅ Done |
| 16 | [16-repair-get-one.md](./16-repair-get-one.md) | `GET /repair/:repairID` | ✅ Done |
| 17 | [17-repair-update.md](./17-repair-update.md) | `PATCH /repair/:repairID` | ✅ Done |
| 18 | [18-repair-finish.md](./18-repair-finish.md) | `POST /repair/finished/:repairID` | ✅ Done |
| 19 | [19-repair-delete.md](./19-repair-delete.md) | `DELETE /repair/:repairID` | ✅ Done |
| 20 | [20-repairs-batch-update.md](./20-repairs-batch-update.md) | `POST /repairs/updates` | ✅ Done |
| 21 | [21-employers-list.md](./21-employers-list.md) | `GET /employers` | ✅ Done |
| 22 | [22-employers-get-one.md](./22-employers-get-one.md) | `GET /employers/:empId` | ✅ Done |
| 23 | [23-employers-update.md](./23-employers-update.md) | `PATCH /employers/:employerID` | ✅ Done |
| 24 | [24-employers-delete.md](./24-employers-delete.md) | `DELETE /employers/:employerID` | ✅ Done |
| 25 | [25-cashbox-get.md](./25-cashbox-get.md) | `GET /cashbox/:id` | ✅ Done |
| 26 | [26-cashbox-update.md](./26-cashbox-update.md) | `PATCH /cashbox/:id` | ✅ Done |

---

## Recommended Build Order

Dependencies flow top-to-bottom. Don't skip ahead.

```
00 Foundation
└── 01 Middleware
    ├── 02-07 Auth routes (any order)
    ├── 08 Car Create → 09-13 remaining car routes
    ├── 14 Repair Create → 15-20 remaining repair routes
    ├── 21 Employers List → 22-24 remaining employer routes
    └── 25 Cashbox Get → 26 Cashbox Update
```

---

## Shared Context

Always include [_context.md](./_context.md) at the top of your AI prompt. It contains:
- Full tech stack
- Folder structure
- Coding conventions
- Database schema
