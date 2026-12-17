@AGENTS.md

# Gym Management System — Claude Code Rules

Never edit or remove the auto-generated blocks in AGENTS.md.
Next.js 16.5 APIs differ from your training data: read `node_modules/next/dist/docs/`
before using any unfamiliar API (e.g. `proxy.ts` replaces `middleware.ts`).

## Stack & Commands
- Next.js 16.5 App Router, React 19, TypeScript strict, PostgreSQL + Drizzle ORM, Redis, Docker Compose.
- pnpm only. Never use npm/yarn or commit other lockfiles.
- `pnpm dev | lint | typecheck | test | verify`
- `pnpm db:generate`, `pnpm db:migrate` (Drizzle), `docker compose up -d` (Postgres + Redis).
- If a command is missing, report it; don't invent an alternative silently.

## Git (non-negotiable)
- Never commit, push, merge, rebase, or reset on `main`.
- Before any edit run `git branch --show-current`; if on `main`, create `feat/<kebab-desc>` (`fix/*` for bugs).
- No force-push, no `--no-verify`, no history rewriting of shared branches.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`, `refactor:`).

## Quality Gates
- `pnpm verify` (lint + typecheck + test) must pass before claiming done or committing.
- Never disable lint rules, add `@ts-ignore`/`@ts-expect-error`, or use `any` to pass a gate.
- Never claim success for checks that failed or were not run; report exact results.

## Authorization Invariants
Follow the repo's existing auth helpers; these are invariants, not function names.
1. Authentication: resolve the actor from the server session, never from client input.
2. Role authorization: roles are `ADMIN | TRAINER | MEMBER`, defined once in the roles module. Deny by default.
3. Resource authorization: every protected data operation enforces ownership/assignment
   in the query itself (e.g. `WHERE memberId = <session user>`). A role alone never grants
   access to every record: a TRAINER sees only assigned members. ADMIN bypass must be explicit.
- Enforce all three server-side in every Server Action, Route Handler, and data-access function.
- `proxy.ts`/middleware and UI hiding are UX only, never security.
- HTTP: 401 unauthenticated; 403 authenticated but not permitted; 404 for inaccessible
  resources when preventing enumeration matters.

## Validation
- Parse every external input (form data, JSON, search/route params, headers, env) with Zod `safeParse` at the boundary.
- Validate env once in a single module; import env only from there.
- Never trust client-sent `userId`, `role`, `price`, or ownership fields.
- No mass assignment: explicit field allowlists for every insert/update.

## Data Layer
- Drizzle only; no string-concatenated SQL, no `sql.raw` with user input.
- Migrations are generated; never hand-edit a migration after it has been applied.
- DB and Redis access only in modules marked `import "server-only"`.

## Secrets
- Never commit `.env*` (except `.env.example`). Never log tokens, passwords, or PII.

## Testing
- Every new Server Action/Route Handler gets Vitest tests for: success, invalid input,
  wrong role, and cross-user (IDOR) access.

## Workflow Skills
- Session end: run the `feature-handoff` skill.
- Before merging changes touching auth, data access, or inputs: run `security-audit`.
