# Authenticated test environment (Phase 4.1)

Status: **blocked in this workspace. No authenticated screenshots exist. None are claimed.**

## What was inspected
- 149 migrations in `supabase/migrations`; no `supabase/config.toml`, no Playwright config, no e2e directory, no seed script.
- `src/__tests__/view-rls.postgres.test.ts` applies every migration to a throwaway Postgres 16 database with `src/__tests__/sql/view-rls-bootstrap.sql`. This gives real row-level security testing at database level, but no sign-in service and no REST layer.

## Why a full local stack could not be built here
A working local Supabase needs GoTrue (sign-in), PostgREST, Storage and Postgres.
1. No Docker daemon is running in the workspace, and the registry (`registry-1.docker.io`) is refused by the network allowlist.
2. The Supabase CLI is not installed. `npx` would need to download it.
3. Building GoTrue from source (cloned from GitHub, which is reachable) fails because the Go module proxy (`proxy.golang.org`) is unreachable.
No workaround was attempted beyond these checks (no other hosts probed).

## Options, all at zero or no-spend unless stated
| Option | Cost | Needs |
|---|---|---|
| A. `supabase start` on a machine with Docker and image-registry access, then run the app against `http://127.0.0.1:54321` | Free | Docker Desktop on a developer laptop; about 4 GB RAM |
| B. A throwaway free-tier hosted Supabase project, never the production project | Free tier, but needs owner approval and a fresh project | Owner decision |
| C. Extend the existing real-Postgres RLS harness with synthetic scenario rows and assert permission boundaries at database level | Free, works in this sandbox | Engineering time |
| D. Component renders with synthetic props, clearly labelled "not an authenticated session" | Free | Engineering time |

Recommendation: A for screenshots and permission-boundary checks, C for CI-safe boundary tests. Production (`nzdejcuvqpebmcqahups`) is never used, and migrations are never applied to it.

## Synthetic scenarios to seed (when A or B is available)
Use `@example.test` addresses only. Generate passwords at seed time into an untracked `.env.test.local`. Commit no credentials.
1. New adult, no analyses. 2. Established adult with 40+ saved analyses (tests the true total versus the 30 used). 3. Junior with parent consent. 4. Junior awaiting consent (locked). 5. Completed analyses. 6. Pending and failed analyses. 7. Scheduled and pending bookings. 8. Academy progress. 9. Account without a paid plan (Coach AI gated). 10. Coach. 11. Parent linked to the junior.
Do not bypass auth, row security, age rules or safeguarding to create them: create users through the normal sign-up path and insert consent through the same tables the app uses.

## What was verified instead
Type check, lint, emoji and stack lint, 255 Jest suites (including the real-Postgres RLS suite) and new unit tests for Home data rules. See PHASE_4_1_QA_REPORT.md.
