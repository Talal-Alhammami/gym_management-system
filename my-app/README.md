# Gym Management System

A role-based gym management app for members, trainers, and administrators. It uses Next.js, PostgreSQL, Drizzle ORM, and Redis.

## Current capabilities

- Members can authenticate, view upcoming classes, create or cancel their own bookings, and access their profile and memberships.
- Trainers can access their assigned classes, view a roster, and record attendance.
- Administrators can manage users, memberships, and class schedules.
- The server enforces role-based access, validates input, limits login attempts, and prevents duplicate or over-capacity bookings.

The landing page, login, member bookings, profile, trainer attendance, and administrator management interfaces are available. Integration and browser tests are the next implementation stage.

## Prerequisites

- Node.js 24.15 or later
- pnpm 12.15 or later (Corepack is recommended)
- Docker Desktop for local PostgreSQL and Redis

## Local setup

```powershell
cd my-app
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open http://localhost:3000. The seed script creates an admin, two trainers, and three members. Its default development password is documented in `db/seed.mts`; set `SEED_PASSWORD` before seeding to override it.

## Environment variables

Copy `.env.example` to `.env` for development. Do not commit `.env` files.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string; required in production |
| `SESSION_TTL_SECONDS` | Session lifetime in seconds; defaults to 7 days |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Local Docker PostgreSQL initialization values |

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm test` | Run unit tests |
| `pnpm verify` | Run lint, type-checking, and unit tests |
| `pnpm check` | Run the full local release gate, including a production build |
| `pnpm db:generate` | Generate a Drizzle migration after a schema change |
| `pnpm db:migrate` | Apply migrations using `.env` when it exists |
| `pnpm db:migrate:test` | Apply migrations using `.env.test` |
| `pnpm db:seed` | Seed an empty non-production database |

## Testing and CI

Unit tests live in `test/`. The CI workflow starts PostgreSQL and Redis, applies database migrations to an isolated test database, and runs `pnpm check` for every pull request to `main`.

Integration and browser end-to-end tests are planned for the later testing stage. Do not use a production database for migrations or seeds.

## Project status

See `docs/handoff.md` for the current implementation status and the next stage.
