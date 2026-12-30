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

## 10. Hosted staging: approval gate, sanitised schema export, and fidelity checklist

Nothing in this section has been run. The hosted project `shiftup-v7-staging` is **not provisioned**: it needs explicit account-owner approval first.

### 10.1 Approval and cost gate (before anything is created)
- Owner approves creation of a separate free-tier Supabase project named `shiftup-v7-staging`, in writing.
- Confirm zero expenditure: free tier, no paid add-ons, no compute upgrade, no overage-capable plan, spend cap on.
- Synthetic data only (seed from `TEST_FIXTURE_SPECIFICATION.md`). Never copy production customer records.
- Production guards stay on (`test-env.guard`). Real notifications, payments and billable AI are disabled in the staging environment variables. Keys are provided by the owner outside the repository; no credentials are committed.
- Nothing in production is changed to match staging.

### 10.2 Sanitised schema-only export (owner or authorised person runs it against production, read-only)
Schema only, no rows:
1. `pg_dump --schema-only --no-owner --no-privileges --schema=public` for the public schema (tables, constraints, indexes, functions, triggers, views, RLS enable/force flags, policies).
2. Separately capture grants: `pg_dump --schema-only --schema=public` with privileges retained, or the existing grants query from `PRODUCTION_GRANTS_VERIFICATION.md`, saved as text.
3. Capture extensions: `select extname, extversion from pg_extension order by 1;`
4. Capture enum and type definitions: `select n.nspname, t.typname, e.enumlabel from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace n on n.oid=t.typnamespace order by 1,2,e.enumsortorder;`
5. Capture `club_members.role` as it really is: `select data_type, udt_name from information_schema.columns where table_name='club_members' and column_name='role';` (resolves the enum vs text discrepancy).
6. Capture the real `profiles` definition (columns, constraints, triggers on `auth.users`).

Exclude: any table data (`--schema-only` guarantees this), `auth` schema records, `storage` object contents, secrets and vault contents, service-role and database credentials, `pg_dump` output of `auth`/`storage` internals. Review the file by search for `COPY` and `INSERT` (expect none) and for key-like strings before it leaves the owner's machine. Do not paste it into chat.

### 10.3 Discrepancies to resolve from that export
| Item | Resolution step |
|---|---|
| `profiles` shape | Compare export with `docs/.../baseline.sql`; update the baseline to match production, not the reverse |
| `club_members.role` enum or text | Use the query in 10.2 step 5; align the baseline |
| Default grants on new tables | Compare `pg_default_acl` and the grants query; staging must grant what production grants |
| Required extensions | From 10.2 step 3; install on the free tier only if available |
| Migration ordering | Apply `supabase/migrations` in filename order on an empty staging DB; any failure is recorded in `MIGRATION_FIDELITY_REPORT.md` |
| RLS compatibility | Run `junior-wellness-boundary.sql` and the permission specs with real authenticated sessions |

### 10.4 Run order once approved
Validate environment guard, apply schema and migrations, seed, reset and reseed, run Playwright with real authenticated sessions (adult, junior, unknown-age, club roles), verify permission boundaries, then document remaining fidelity gaps. The Phase 4.2 baseline screenshots come from this run and nothing earlier.
