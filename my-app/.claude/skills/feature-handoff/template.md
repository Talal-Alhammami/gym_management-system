## YYYY-MM-DD — <short feature title>

**Branch:** `feat/<name>`

### Summary
<2–4 sentences: what changed and why.>

### Files changed
| Status (committed/staged/unstaged/untracked) | File | Purpose |
| --- | --- | --- |
| | | |

### Gate results
| Gate | Result (PASS/FAIL/NOT RUN) | Notes |
| --- | --- | --- |
| `pnpm lint` | | |
| `pnpm typecheck` | | |
| `pnpm test` | | |

### Manual Test Checklist
**Setup:** `docker compose up -d` · `pnpm db:migrate` · seed/test accounts: <list>

#### <Feature name>
- [ ] Happy path: <steps> → <expected result>
- [ ] Validation: <invalid input> → <expected error>
- [ ] ADMIN: <action> → allowed
- [ ] TRAINER (assigned member): <action> → allowed / denied (403)
- [ ] TRAINER (unassigned member): <action> → 404
- [ ] MEMBER (own record): <action> → allowed
- [ ] MEMBER (other member's ID, IDOR): <action> → 404
- [ ] Unauthenticated: <action> → 401 / redirect to sign-in
- [ ] Empty, loading, and error UI states render correctly

### DB migrations / env vars
- Migrations: <file names or "none">
- Env vars added to `.env.example`: <names or "none">

### Known issues
- <issue or "none">

### Remaining tasks
- [ ] <task>

### Next steps
1. <next action>

---
