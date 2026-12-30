# Run the authenticated acceptance tests on your iMac (staging only)

Target: the existing free project `shiftup-v7-staging` (ref `ahuntxoielnymgiazwkz`, organisation ShiftUp Staging). No new project, no spend. Production ref `nzdejcuvqpebmcqahups` is refused by every script.

Why on the iMac: from the Claude workspace the staging HTTPS API answers (HTTP 401 without a key, which only proves the web host is reachable). The PostgreSQL host `db.ahuntxoielnymgiazwkz.supabase.co` does not resolve from the workspace, so migrations and seeding cannot run there. Migration connectivity is therefore NOT verified from the workspace; `check` below verifies it on your machine.

Verified in the workspace already: all repository migrations (including the three 29 December Scores migrations) apply in order on a local PostgreSQL on top of `test-env/supabase/baseline.sql`; the 11 synthetic accounts seed, reseed and reset cleanly; the superseded adult-only safeguarding migration is absent and a test fails if it appears (`npx jest src/__tests__/test-env`: 19 tests). NOT verified: anything against the hosted staging project, or the Playwright specs.

## Accounts (all `@example.test`, passwords generated locally into `test-env/.accounts.json`, git-ignored, never printed)
adult.new, adult.established (40 analyses, bookings), adult.paid-off, adult.independent (no club), junior.consented (14, parent consent), junior.young (10, parent consent), junior.pending (no parent, no consent), junior.unknown-age (no date of birth), coach, parent, club.admin.

## Commands (Terminal on the iMac)
```
cd /Users/ishwarsuresh/clubpulse
git status                      # expect: clean. If not, stash or commit first.
git fetch origin && git checkout release/shiftup-v8-0-rc && git pull
brew install libpq && brew link --force libpq    # only if `psql --version` fails
npm ci
scripts/test-env/staging-run.sh init
```
`init` shows three hidden prompts: staging anon key, staging service_role key, staging database connection string (Connect > Session pooler). Take them from the STAGING project only. Expected: `Wrote .env.test.local (mode 600, git-ignored).` Values are never echoed, committed or sent anywhere.
```
scripts/test-env/staging-run.sh check
```
Expected: `Database connection check:` lines accepting a staging host (`db.ahuntxoielnymgiazwkz.supabase.co` or a `*.pooler.supabase.com` host with user `postgres.ahuntxoielnymgiazwkz`), `passed` from validate-env, a line like `connected as postgres to postgres`, then `Checks passed.` It refuses if auth.users has more than 20 rows. If the direct host does not resolve on your network, use the session pooler string.
```
scripts/test-env/staging-run.sh migrate
```
Expected: one `apply <file>` per migration, then `Migrations applied to staging.` On failure it prints `FAILED at <file>`: send me that name and the error.
```
scripts/test-env/staging-run.sh seed
```
Expected: `Seeded 11 synthetic accounts...` twice (seed, reset, reseed) then `Seed, reset and reseed finished.`
```
scripts/test-env/staging-run.sh test
```
Expected: Playwright list output for desktop 1440 and mobile 390, written to `test-env/results/playwright.txt`; screenshots of failures in `e2e/test-results/`. Send me those two paths' contents (no credentials are in them).

## What the specs check (approved junior policy, not adult-only)
Juniors (consented, young, no consent) are refused the adult-only commercial pages (Charity, Fee Offset, Community Pot, Sponsor a Kid) with the junior message; unknown-age fails closed with "Add your date of birth"; support signposting is open without consent; a consented 14-year-old reaches Wellness overview, My Routine and the check-in API; a consented 10-year-old is refused the check-in API; adults and the independent adult reach Wellness and Charity; parent, coach and club admin sign in. Thresholds are the provisional policy of record (age 14) and still need safeguarding-lead review.

## Leave unset
Payments, email, push, Anthropic, Net Lab and tracker variables. `NET_LAB_PACE_STORED` must not be set. The guard refuses to start otherwise.
