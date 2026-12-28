# Authenticated test environment

Status: **prepared, not run.** This workspace has no container runtime and cannot reach the Supabase registry, so the local stack was never started and no authenticated browser session was captured. What is verified is stated in section 9.

## 0. Status (Mon 2026-12-28)

- **Not running.** This workspace has the Docker client but no Docker daemon, and the Supabase image registry and CLI download hosts are outside the network allowlist, so Option A cannot start here. Nothing was provisioned.
- **Option B is not created.** Recommended: a dedicated free-tier hosted Supabase project named `shiftup-v7-staging`, separate from production. Creating it needs explicit account-owner approval, so it has not been created. On approval the checks in section 3 and the fidelity gaps in `MIGRATION_FIDELITY_REPORT.md` are done first.
- **Not executed:** environment validation against a live stack, migration application on Supabase, account creation, seeding, reset, Playwright authentication, adult/junior boundary run, authenticated screenshots. The scripts, specs and guards exist and are tested only as far as section 8 states.
- No production parity is claimed.

## 1. Rules

- Never connects to production (project `nzdejcuvqpebmcqahups`, www.shiftup.club). `scripts/test-env/guard.cjs` rejects the production ref in any variable, URL, or JWT `ref` claim, and rejects the production host.
- Synthetic accounts (`@example.test`) and invented cricket data only. No real club, person or footage.
- No credentials in the repository. Passwords are generated at seed time into `test-env/.accounts.json` (git-ignored, mode 600) and are never printed.
- Auth, row security, consent and the under-18 lock are not bypassed. Accounts are created through the sign-up service and sign in through the real form.
- No real email, payment, push notification or billable AI work. The guard refuses to run if `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, Stripe, Square, Awin or Net Lab service variables are set.
- A hosted project is allowed only after explicit owner approval and a dedicated free-tier project. **No hosted project has been created.** It needs `SHIFTUP_TEST_PROJECT_REF=<ref>` and `SHIFTUP_TEST_PROJECT_APPROVED=owner-approved`, and every key must carry that same ref.

## 2. Option A: local Supabase (recommended)

Needs Docker and the Supabase CLI on a developer machine.

1. `node scripts/test-env/check-migrations.mjs` (no database needed).
2. `node scripts/test-env/prepare.mjs` builds `test-env/supabase/` (git-ignored): config, a baseline file, the 149 repository migrations, and a production-shape fix, in that order.
3. `cd test-env && supabase start`. Copy the local URL, anon key and service role key from `supabase status`.
4. Create `.env.test.local` in the repository root (git-ignored):
   `SHIFTUP_TEST_ENV=1`, `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=...`, `SUPABASE_SERVICE_ROLE_KEY=...`, `TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres`, `NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100`.
5. `node scripts/test-env/validate-env.mjs` must print "passed".
6. `node scripts/test-env/seed.mjs`, then run the app with those variables on port 3100 (`next dev -p 3100`).
7. `cd e2e && npm install && npx playwright install chromium && npx playwright test`.

Mail is caught by the local mail catcher in the Supabase stack (confirmations are off in the template config). Nothing leaves the machine.

## 3. Option B: dedicated hosted test project

Only after the owner approves. Free tier, separate organisation or at least a separate project, never linked to this repository's `supabase/.temp`. Apply the same prepared migrations through the SQL editor or CLI, then use the same scripts with the two approval variables above. Free-tier projects pause after inactivity and have no backups, so treat the data as disposable.

## 4. Migration compatibility (found by applying them to bare Postgres)

| Gap | Cause | Handling |
|---|---|---|
| `public.profiles` missing | Exists only in production, outside migrations | `test-env/supabase/baseline.sql` creates a stand-in with own-row row security |
| `club_members.role` | Production column is the `user_role` enum; the migration leaves a text check that rejects some roles | `after-migrations.sql` drops `club_members_role_check` |
| `auth`, `storage` schemas | Provided by the Supabase image | Stub in the Jest harness only |
| Profile rows | Created by the app (`ensureProfile`) | Seed inserts them |

These are fidelity gaps: the test database is close to, not identical to, production. Anything touching `profiles` policies must be checked against production by the owner.

## 5. Reset

`node scripts/test-env/reset.mjs` removes scenario data and the `@example.test` accounts (same guard). `supabase db reset` wipes a local stack. Seeding twice is safe (verified in `test-env.seed.postgres.test.ts`).

## 6. External services to isolate

| Service | Treatment |
|---|---|
| Email (Resend) | Key unset. Auth mail goes to the local catcher |
| Payments (Stripe, Square) | Keys unset. Paid screens are checked only as locked or entitled states |
| AI (Anthropic) | Key unset. Coach AI is checked up to the entitlement and restriction states |
| Awin | Unset |
| Net Lab tracker and pose services | URLs unset. Manual mode |
| Push notifications | No device tokens are seeded |
| Google sign-in | Not configured. Email and password only |

## 7. Playwright

`e2e/` is its own package (root lockfile untouched), excluded from the app's TypeScript and ESLint. `global-setup.ts` runs the guard first. Specs: `player-home`, `junior-restrictions` (needs the safeguarding change in the build under test), `analysis-states` (pending and failed analyses are client states with no database column, so they use request interception). Screenshots go to `e2e/test-results/` at 1440px and 390px. Component previews with synthetic props, if added, must be labelled "component preview, not an authenticated session".

## 8. Real-Postgres coverage that does run here

`src/__tests__/test-env.seed.postgres.test.ts` applies bootstrap, all migrations and the fix, seeds twice, checks the age and consent cases, resets, and reseeds. `junior-wellness-boundary.sql` (safeguarding PR) covers the data boundary. `test-env.guard.test.ts` covers the guard.

## 9. What was and was not verified

Verified: guard logic, migration file checks, seed and reset against real Postgres, TypeScript, lint. **Not verified:** Supabase CLI start-up and `config.template.toml` (written from memory of the CLI, unverified), the auth admin calls in `seed.mjs`, any Playwright run, any authenticated page render, 1440px and 390px captures, physical phone, Firefox, WebKit, screen reader. No visual approval or accessibility claim is made.
