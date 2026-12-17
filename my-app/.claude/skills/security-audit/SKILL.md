---
name: security-audit
description: Use before merging changes that touch authentication, Server Actions, Route Handlers, database queries, or user input. Read-only audit that reports evidence-backed findings and a PASS / FAIL / INCOMPLETE verdict.
---

# Security Audit (read-only)

Never edit code, configs, or dependencies. Report only. Rules being checked are defined in CLAUDE.md.

## Scope
Unless the user gives explicit paths, audit ALL of:
- Committed changes since the merge-base: `git diff $(git merge-base HEAD main)..HEAD`
- Staged: `git diff --cached`; unstaged: `git diff`
- Relevant untracked files: `git ls-files --others --exclude-standard`
- Unchanged code that the changed code calls into (auth helpers, data-access functions, roles module).
Never assume `git diff main...HEAD` is the whole current work.

## Checklist (grep hints)
1. **AuthN → role → resource order**: every `'use server'` export and `app/**/route.ts`
   handler authenticates, checks role, then enforces ownership/assignment.
   `rg -n "use server" -g "*.ts*"`, `rg -n "export (async )?function (GET|POST|PUT|PATCH|DELETE)" app`
2. **Input validation**: every input Zod-parsed with `safeParse`; no `as` casts on request data.
   `rg -n "formData.get|await req(uest)?\.json\(|searchParams|params\." -g "*.ts*"`, `rg -n " as [A-Z]" -g "*.ts*"`
3. **IDOR**: queries on owned data are scoped in the WHERE clause; actor identity never from
   body/params; correct 401/403/404. `rg -n "userId|memberId|trainerId" -g "*.ts*"`
4. **Mass assignment**: no spreading parsed input into insert/update without an allowlist.
   `rg -n "\.(values|set)\(\s*\{?\s*\.\.\." -g "*.ts*"`
5. **Injection / XSS / redirects**: `rg -n "sql\.raw|dangerouslySetInnerHTML|redirect\(" -g "*.ts*"`
6. **Secrets & leaks**: secrets in code or logs, `NEXT_PUBLIC_` exposure, server modules
   imported into `'use client'` files. `rg -n "NEXT_PUBLIC_|console\.(log|error)|process\.env" -g "*.ts*"`
7. **Redis**: rate limiting on login and sensitive mutations, namespaced keys, TTLs on sessions.
   `rg -n -i "redis|ratelimit|expire" -g "*.ts"`
8. **Cookies & headers**: `httpOnly`/`secure`/`sameSite`; CSRF protection on non-Action route
   handlers; security headers in `next.config.ts`. `rg -n -i "cookies\(\)|set-cookie|headers\(" -g "*.ts*"`
9. **Dependencies**: `pnpm audit --prod`.

## Rules
- Every finding needs evidence (file:line) or a clearly explained vulnerable code path.
- Label each finding **Confirmed** or **Potential (needs verification)**. No padding, no generic advice.
- Severity: Critical / High / Medium / Low.

## Output
| Severity | Confirmed/Potential | File:line | Issue | Exploit scenario | Fix | Regression test |
| --- | --- | --- | --- | --- | --- | --- |

Then list surfaces inspected and any not inspected, and give one verdict:
- **FAIL**: any Confirmed Critical or High finding.
- **PASS**: no Confirmed Critical/High AND every critical surface in scope was inspected.
- **INCOMPLETE**: otherwise (state what was not inspected and why).
