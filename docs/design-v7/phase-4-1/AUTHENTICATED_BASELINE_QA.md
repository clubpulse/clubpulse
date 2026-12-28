# Authenticated baseline QA (status at Mon 2026-12-28)

**Status: not run. No authenticated browser results exist yet.** This document records what was and was not done so nothing is implied.

## Why
Hosted staging (`shiftup-v7-staging`, ref `ahuntxoielnymgiazwkz`) is reachable over HTTPS from the workspace (the health endpoint answered 401 without a key, which is expected). Applying migrations needs a Postgres connection or a Supabase management token. The workspace allows HTTPS only, and `db.<ref>.supabase.co` does not resolve from it. A management token would grant access to every project in the account, including production, so none was created or requested. Pushing 150 migrations (about 620 KB) through the dashboard SQL editor by hand was judged unsafe and impractical.

## What was verified instead
| Check | Result |
|---|---|
| Baseline + all repository migrations + after-migrations apply to an empty Postgres 16 | Pass |
| Profiles, enums, grants, policies, `club_members`, `creds_wallets`, profile and auth triggers match production catalogue facts | Pass (`test-env.fidelity.postgres.test.ts`) |
| Seed scenarios and reset/reseed on the same stack | Pass (`test-env.seed.postgres.test.ts`) |
| Safeguarding boundary migration applies on top; seven restrictive "adults only" policies | Pass |
| Combined baseline #387: full Jest | 2904 passed; one failure in the new fidelity test on CI's newer Postgres, fixed in the next commit |

These are database-level checks on a local throwaway Postgres. They are not browser tests, not physical-phone, Firefox, WebKit or screen-reader checks, and make no accessibility or visual-approval claim.

## Not run
Authenticated Playwright (player home, junior restrictions, analysis states), adult/junior access boundaries in a browser, analysis ownership and linked-coach checks against a live auth service, Player Home verification, and all screenshots.

## To unblock
Run `LOCAL_EXECUTION_GUIDE.md` on your computer (about ten commands), or provide a database connection to staging only through an approved local env file.
