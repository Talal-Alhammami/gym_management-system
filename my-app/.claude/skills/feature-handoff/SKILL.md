---
name: feature-handoff
description: Use at the end of a session or when the user says "handoff" or "wrap up". Collects the current work, runs quality gates, generates a Manual Test Checklist, and prepends a dated entry to docs/handoff.md.
---

# Feature Handoff

Produce an honest, reproducible handoff of the current work. Security and coding rules
live in CLAUDE.md; this skill only documents state.

## Steps

1. **Collect context** (run all; don't skip untracked work):
   - `git branch --show-current`
   - `git status --short`
   - `git log --oneline $(git merge-base HEAD main)..HEAD` (if `main` has no commits, use all commits on the branch)
   - `git diff --stat $(git merge-base HEAD main)..HEAD` (committed)
   - `git diff --cached --stat` (staged) and `git diff --stat` (unstaged)
   - `git ls-files --others --exclude-standard` (relevant untracked files)
   - New migrations under the Drizzle migrations folder and new keys in `.env.example`.

2. **Run quality gates**: `pnpm verify` (or `pnpm lint`, `pnpm typecheck`, `pnpm test`
   individually to isolate failures). Record each as PASS / FAIL / NOT RUN with a one-line reason.

3. **Generate a Manual Test Checklist** (Markdown checkboxes), grouped per changed feature:
   - Happy path end to end.
   - Validation errors (invalid/missing fields, boundary values).
   - Each role: ADMIN, TRAINER, MEMBER, allowed and denied cases with expected 401/403/404.
   - Cross-user IDOR attempt (e.g. MEMBER A requests MEMBER B's resource by ID; TRAINER requests an unassigned member).
   - Empty, loading, and error UI states.
   - Setup: `docker compose up -d`, `pnpm db:migrate`, required seed data and test accounts.

4. **Update `docs/handoff.md`**: fill [template.md](template.md) and prepend the section
   directly below the file header (newest first). Never delete or overwrite older entries.
   Create the file with a `# Handoff Log` header if missing.

5. **Finish**:
   - Never mark untested functionality as verified; list it under Known issues or Remaining tasks.
   - Do not commit or push.
   - Print the new section and stop.
