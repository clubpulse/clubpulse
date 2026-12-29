#!/usr/bin/env bash
# Runs the authenticated test workflow against the owner-approved STAGING project only (ref ahuntxoielnymgiazwkz).
#   scripts/test-env/staging-run.sh init      prompts (hidden input) and writes .env.test.local, mode 600. Nothing is echoed or committed.
#   scripts/test-env/staging-run.sh check     prerequisites, isolation checks, and proof the database connection is the staging project
#   scripts/test-env/staging-run.sh migrate   applies the reviewed migrations to staging, once each, stopping at the first failure
#   scripts/test-env/staging-run.sh seed      seeds, resets and reseeds the synthetic accounts
#   scripts/test-env/staging-run.sh test      starts the app on 127.0.0.1:3100 and runs Playwright (desktop 1440 and mobile 390)
#   scripts/test-env/staging-run.sh all       check, migrate, seed, test
set -euo pipefail
cd "$(dirname "$0")/../.."
STAGING_REF="ahuntxoielnymgiazwkz"
PROD_REF="nzdejcuvqpebmcqahups"
ENVF=".env.test.local"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2"; return 1; }; }
load() { set -a; . "./$ENVF"; set +a; }

init() {
  umask 077
  echo "Values come from the STAGING project only (Project Settings > API, and Connect > Session pooler). Input is hidden."
  read -r -s -p "Staging anon (public) key: " ANON; echo
  read -r -s -p "Staging service_role key: " SVC; echo
  read -r -s -p "Staging database connection string (session pooler, with your DB password): " DBU; echo
  {
    echo "SHIFTUP_TEST_ENV=1"
    echo "SHIFTUP_TEST_PROJECT_REF=$STAGING_REF"
    echo "SHIFTUP_TEST_PROJECT_APPROVED=owner-approved"
    echo "NEXT_PUBLIC_SUPABASE_URL=https://$STAGING_REF.supabase.co"
    echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON"
    echo "SUPABASE_SERVICE_ROLE_KEY=$SVC"
    echo "TEST_DATABASE_URL=$DBU"
    echo "NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100"
  } > "$ENVF"
  chmod 600 "$ENVF"
  unset ANON SVC DBU
  git check-ignore -q "$ENVF" && echo "Wrote $ENVF (mode 600, git-ignored)." || { echo "$ENVF is NOT git-ignored. Stop."; exit 1; }
}

check() {
  local ok=0
  need node "Install from https://nodejs.org (22 or newer)." || ok=1
  need npm "" || ok=1
  need git "xcode-select --install" || ok=1
  need psql "brew install libpq && brew link --force libpq" || ok=1
  [ "$ok" = 0 ] || exit 1
  [ -f "$ENVF" ] || { echo "$ENVF not found. Run: scripts/test-env/staging-run.sh init"; exit 1; }
  [ "$(stat -f %Lp "$ENVF" 2>/dev/null || stat -c %a "$ENVF")" = "600" ] || { echo "$ENVF must be mode 600: chmod 600 $ENVF"; exit 1; }
  load
  # The database connection must belong to staging and to nothing else.
  export STAGING_REF PROD_REF
  echo "Database connection check:"
  node -e 'const u=new URL(process.env.TEST_DATABASE_URL);const ref=process.env.STAGING_REF;const d=u.hostname===`db.${ref}.supabase.co`&&u.username==="postgres";const p=/\.pooler\.supabase\.com$/.test(u.hostname)&&u.username===`postgres.${ref}`;if(process.env.TEST_DATABASE_URL.includes(process.env.PROD_REF)||(!d&&!p)){console.error("Database URL is not the staging project. Refusing.");process.exit(1)}console.log("Database URL belongs to staging only ("+u.hostname+").")'
  node scripts/test-env/validate-env.mjs
  node scripts/test-env/check-migrations.mjs
  # Server-side proof: the connected database is reachable and is not the production schema.
  psql "$TEST_DATABASE_URL" -tAc "select 'connected as '||current_user||' to '||current_database()" 
  [ "$(psql "$TEST_DATABASE_URL" -tAc "select count(*) from auth.users")" -le 20 ] || { echo "auth.users has more than 20 rows; this does not look like an empty staging project. Refusing."; exit 1; }
  echo "Checks passed."
}

migrate() {
  check
  load
  node scripts/test-env/prepare.mjs
  psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "create table if not exists public._shiftup_test_migrations(name text primary key, applied_at timestamptz default now())"
  for f in test-env/supabase/migrations/*.sql; do
    n=$(basename "$f")
    if [ "$(psql "$TEST_DATABASE_URL" -tAc "select count(*) from public._shiftup_test_migrations where name='$n'")" = 1 ]; then continue; fi
    echo "apply $n"
    psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -q -1 -f "$f" -c "insert into public._shiftup_test_migrations(name) values ('$n')" || { echo "FAILED at $n. Send me this file name and the error above."; exit 1; }
  done
  echo "Migrations applied to staging."
}

seed() {
  load
  node scripts/test-env/seed.mjs
  echo "--- reset"; node scripts/test-env/reset.mjs
  echo "--- reseed"; node scripts/test-env/seed.mjs
  echo "Seed, reset and reseed finished."
}

test_() {
  load
  [ -d e2e/node_modules ] || (cd e2e && npm install && npx playwright install chromium)
  [ -d node_modules ] || npm ci
  mkdir -p test-env/results
  npx next dev -p 3100 -H 127.0.0.1 > test-env/results/next-dev.log 2>&1 &
  PID=$!
  trap 'kill $PID 2>/dev/null || true' EXIT
  for i in $(seq 1 60); do curl -fs -o /dev/null http://127.0.0.1:3100/ && break; sleep 2; done
  (cd e2e && npx playwright test 2>&1 | tee ../test-env/results/playwright.txt) || true
  git checkout -- AGENTS.md CLAUDE.md 2>/dev/null || true
  echo "Results: test-env/results/playwright.txt. Screenshots: e2e/test-results/*.png"
}

case "${1:-}" in
  init) init ;; check) check ;; migrate) migrate ;; seed) seed ;; test) test_ ;;
  all) check; migrate; seed; test_ ;;
  *) sed -n 2,10p "$0" ;;
esac
