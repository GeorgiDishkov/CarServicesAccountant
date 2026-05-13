# CarAccountant — New Version Tech Stack

This document defines the agreed technology stack for the rewrite. Use it as the reference for all implementation sessions.

---

## Frontend

| Area | Technology | Version / Notes |
|------|-----------|-----------------|
| Framework | **SolidJS** | Fine-grained reactivity, no virtual DOM, JSX syntax |
| Meta-framework | **SolidStart** | File-based routing, SSR support, built on Vite |
| Server state | **TanStack Query** (Solid adapter) | `@tanstack/solid-query` — replaces RTK Query |
| Client state | **Solid Stores** | Built-in to SolidJS — replaces Redux entirely |
| Routing | **Solid Router** | Bundled with SolidStart |
| Styling | **SCSS** | Component-scoped stylesheets, global variables/mixins system |
| Icons | **Lucide (Solid port)** | `lucide-solid` |
| Language | **TypeScript** | Strict mode |
| Build tool | **Vite** | Via SolidStart |

### Why these choices
- SolidJS gives near-native DOM performance with familiar JSX — minimal relearning from React
- SolidStart handles routing + SSR in one layer, no extra React Router equivalent needed
- Solid Stores are reactive out of the box — no boilerplate actions/reducers/slices
- SCSS keeps full flexibility: nesting, mixins, variables, component isolation — cleaner than utility classes
- TanStack Query handles all async server state (caching, invalidation, loading/error states)

---

## Backend

| Area | Technology | Version / Notes |
|------|-----------|-----------------|
| Runtime | **Bun** | Drop-in Node.js replacement, faster cold starts, built-in test runner |
| Framework | **Hono** | Ultrafast, TypeScript-first, Express-like API surface |
| ORM | **Drizzle ORM** | Type-safe SQL, zero-overhead queries, schema-as-code |
| Database | **PostgreSQL via Neon** | Serverless Postgres, keep existing Neon instance |
| Auth | **JWT + oslo** | `oslo` for crypto/token utilities (by Lucia author), bcrypt for password hashing |
| Environment | **dotenv** | `.env` files for secrets |
| Language | **TypeScript** | Strict mode, ESM modules |

### Why these choices
- Hono is significantly faster than Express, has first-class TypeScript support, and the API is nearly identical — easy migration
- Drizzle replaces raw `pg` queries with a fully type-safe query builder — no magic, just SQL with types
- Bun speeds up installs, runs, and test execution — fully compatible with the Node.js ecosystem
- Neon PostgreSQL stays — it's already serverless-ready and the schema is solid
- oslo is a modern, minimal auth utility set — avoids rolling crypto primitives by hand

---

## Project Structure (planned)

```
CarAccountantNewVersion/
├── frontend/                  # SolidStart app
│   ├── src/
│   │   ├── routes/            # File-based pages (SolidStart)
│   │   ├── components/        # Shared UI components
│   │   ├── stores/            # Solid stores (client state)
│   │   ├── queries/           # TanStack Query hooks
│   │   ├── styles/            # Global SCSS, variables, mixins
│   │   └── types/             # Shared TypeScript types
│   └── vite.config.ts
│
├── backend/                   # Hono + Bun app
│   ├── src/
│   │   ├── routes/            # Hono route handlers
│   │   ├── controllers/       # Request/response logic
│   │   ├── services/          # Business logic
│   │   ├── db/
│   │   │   ├── schema.ts      # Drizzle schema definitions
│   │   │   └── index.ts       # DB connection (Neon + Drizzle)
│   │   ├── middleware/        # Auth, error handling
│   │   └── types/             # Shared TypeScript types
│   └── drizzle.config.ts
│
└── AGENT.md                   # This file
```

---

## Data Model (carry over from old project)

Entities to replicate with Drizzle schema:
- `companies` — multi-tenant root entity
- `employers` — staff/mechanics per company
- `cars` — vehicle records
- `repairs` — service records linked to cars
- `parts` — line items within a repair
- `cashbox` — financial tracking per company

---

## Migration Notes (from old stack)

| Old | New | Action |
|-----|-----|--------|
| React 19 | SolidJS | Rewrite components in Solid JSX |
| Redux Toolkit | Solid Stores | Replace slices with `createStore` |
| RTK Query | TanStack Query | Replace `createApi` with `createQuery` |
| React Router | Solid Router / SolidStart | Move to file-based routes |
| Express | Hono | Port routes/middleware — near 1:1 syntax |
| Raw `pg` queries | Drizzle ORM | Define schema, replace SQL strings |
| Node.js | Bun | Replace `node` runtime calls |
| MongoDB (unused) | Remove | Was never primary, drop entirely |
| SCSS | SCSS | Keep as-is |
| Neon PostgreSQL | Neon PostgreSQL | Keep as-is |

---

## Environment Variables (backend)

```
DATABASE_URL=        # Neon connection string
JWT_SECRET=          # JWT signing secret
JWT_REFRESH_SECRET=  # JWT refresh signing secret
PORT=8000
NODE_ENV=development
```

---

## Not included / decided against

- **Tailwind CSS** — SCSS preferred for flexibility and clean separation
- **Prisma** — Drizzle chosen for lighter weight and better performance
- **GraphQL** — REST is sufficient for this app's complexity
- **Mongoose / MongoDB** — PostgreSQL is the sole database
