# Migration fidelity report

Status: documented, NOT executed. The authenticated environment could not be run in this workspace, so nothing here is claimed as production parity.

## Authoritative schema
There is no single authoritative schema in the repository. Production is the source of truth; `supabase/migrations/` is incomplete against it. The owner needs to supply a schema-only dump of production (`public`, plus the RLS policies and grants) so the gaps below can be closed by comparison, not by guesswork.

## Known gaps and how each is handled today

| # | Gap | Production | Migrations | Handling in the test environment | Risk if wrong |
|---|---|---|---|---|---|
| 1 | `public.profiles` | Exists, created outside migrations | Not created | `test-env/supabase/baseline.sql` creates a stand-in (own-row row security, `date_of_birth` etc.) | Profile policies, the DOB protection trigger and anything reading `profiles` may behave differently |
| 2 | `club_members.role` | `user_role` enum | Text column with a check that rejects some roles | `after-migrations.sql` drops `club_members_role_check` | Role-dependent screens and policies may differ |
| 3 | `auth` and `storage` schemas | Provided by Supabase | Not in migrations | Supplied by the Supabase image (local) or the hosted project; stubbed only in the Jest harness | Harness results are not an authentication test |
| 4 | Profile rows | Created by the app (`ensureProfile`) | n/a | Seed inserts them | Sign-up path itself is not exercised |
| 5 | Default grants to `authenticated` | Supabase defaults (broad) | Not stated | Jest harness grants SELECT only; the boundary test grants writes temporarily | Direct-write behaviour unproven until the production grants query is run (see JUNIOR_ACCESS_SECURITY_QA.md) |

Both workarounds (1, 2) are explicit, documented and checked by `scripts/test-env/check-migrations.mjs`. They are not silent, but they are assumptions until compared with production.

## Migration requirements
- Apply `supabase/migrations/` in order to a fresh database after `baseline.sql`, then `after-migrations.sql`.
- Migration `20261228000001_junior_feature_data_boundary.sql` (PR #383) is NOT applied anywhere; it is outside the test baseline until the owner approves it.
- No migration is applied to production by this work.

## What was verified
- Migrations plus the two workaround files apply to bare Postgres 16 and the seed and reset scripts run (Jest real-Postgres tests, 6 passed).
- Not verified: Supabase local stack, hosted project, GoTrue sign-in, Playwright authentication, any authenticated screenshot, production parity.

## Remaining differences (cannot be closed without the production dump)
Profiles table definition and policies; enum versus text on `club_members.role`; any other table or function created outside `supabase/migrations/`; production grants and extensions.
