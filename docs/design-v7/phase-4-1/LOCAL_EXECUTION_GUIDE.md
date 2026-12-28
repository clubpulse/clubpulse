# Running the authenticated test workflow on your computer

Why this exists: the Claude workspace cannot reach `*.supabase.co`, `api.supabase.com` or the Supabase CLI hosts, so it cannot seed or drive the hosted staging project. Everything below runs on **your** computer. Nothing here touches production.

Hosted staging already exists: project **`shiftup-v7-staging`**, ref **`ahuntxoielnymgiazwkz`**, in the free organisation **ShiftUp Staging** (Free plan, spend cap on, no invoices). It is empty. Its database password was generated in the dashboard and was never shown to Claude; reset it under Project Settings > Database if you did not save it.

Use the combined baseline branch from PR #387 (`stack-check/safeguarding-into-design`, with the corrections in this change merged in). Do not merge any PR.

## Quick path (Mac, Terminal)
```
git fetch origin && git checkout stack-check/safeguarding-into-design && git pull
brew install libpq && brew link --force libpq      # psql; skip if installed
scripts/test-env/staging-run.sh init               # hidden prompts; writes .env.test.local mode 600
scripts/test-env/staging-run.sh check              # isolation + proves the database URL is staging
scripts/test-env/staging-run.sh migrate
scripts/test-env/staging-run.sh seed               # seed, reset, reseed
scripts/test-env/staging-run.sh test               # Playwright 1440 and 390; screenshots in e2e/test-results
```
Use the **session pooler** string (Connect > Session pooler) if the direct host does not resolve on your network. The script accepts only `db.<staging ref>.supabase.co` or a pooler host with user `postgres.<staging ref>` and refuses anything mentioning production. The sections below are the same steps by hand.

## 0. Once
```
git fetch origin && git checkout stack-check/safeguarding-into-design && git pull
npm ci
cd e2e && npm install && npx playwright install chromium && cd ..
```

## 1. Secrets file (git-ignored, never committed, never pasted into chat)
Create `.env.test.local` in the repository root. Take values from the **staging** project only (Project Settings > API, and Connect > direct connection / session pooler):
```
SHIFTUP_TEST_ENV=1
SHIFTUP_TEST_PROJECT_REF=ahuntxoielnymgiazwkz
SHIFTUP_TEST_PROJECT_APPROVED=owner-approved
NEXT_PUBLIC_SUPABASE_URL=https://ahuntxoielnymgiazwkz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<staging anon key>
SUPABASE_SERVICE_ROLE_KEY=<staging service_role key>
TEST_DATABASE_URL=<staging Postgres connection string>
NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100
```
Leave every payment, email, Anthropic, Net Lab and tracker variable **unset**. Do not set `NET_LAB_PACE_STORED`.

## 2. Check isolation
```
node scripts/test-env/check-migrations.mjs
node scripts/test-env/validate-env.mjs        # must print "passed"; it refuses the production ref and host
```

## 3. Build and apply the schema to staging only
```
node scripts/test-env/prepare.mjs
for f in test-env/supabase/migrations/*.sql; do echo "$f"; psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f" || break; done
```
Order: `baseline.sql` (verified production profiles, enums, `club_members`), the repository migrations in filename order (this includes the proposed safeguarding migration `20261228000001`), then `after-migrations.sql`. Stop at the first failure and send the file name and error.

## 4. Seed, reset, reseed
```
node scripts/test-env/seed.mjs
node scripts/test-env/reset.mjs
node scripts/test-env/seed.mjs
```
Passwords are generated into `test-env/.accounts.json` (git-ignored) and are not printed.

## 5. Run the app and Playwright
```
npx next dev -p 3100        # leave running; it rewrites AGENTS.md / CLAUDE.md, so run: git checkout -- AGENTS.md CLAUDE.md before committing
cd e2e && npx playwright test
```
Specs: `player-home`, `junior-restrictions`, `analysis-states`. Screenshots (1440 and 390 wide) go to `e2e/test-results/`.

## 6. Send back
The `e2e/test-results/` screenshots, the Playwright list output, and any failing migration file with its error. Nothing else.

## What stays off
Real payments, email, push, billable AI and Net Lab services. The guard refuses to run if their variables are set.
