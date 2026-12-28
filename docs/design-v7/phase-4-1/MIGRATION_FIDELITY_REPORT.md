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

## Verified production facts (Mon 2026-12-28, read-only catalogue queries)

Source: production `nzdejcuvqpebmcqahups`, run under the owner's written authorisation. Catalogue metadata and counts only; no customer rows; nothing modified. A full schema-only dump has **not** been taken yet (see STAGING_SETUP_REPORT.md), so table, index, function and trigger definitions are still unverified beyond what is listed here.

| Gap | Verified production fact | Resolution |
|---|---|---|
| `club_members.role` enum vs text | **Enum** `user_role` (NOT NULL), labels `player, volunteer, coach, club_admin, parent, merchant` | Baseline must create `user_role` with those labels. Do not use text. |
| `profiles.role` | `text` (separate column) | Keep as text; guarded by the `profiles_protect_role` trigger. |
| `public.profiles` shape | 34 columns including `date_of_birth date`, `age_confirmed_18`, `age_confirmed_at`, `dob_confirmed_by`, `dob_confirmed_at`, `age_years int2`, `primary_sport` (enum `sport`), push token fields, onboarding fields, `club_or_academy` | Baseline column list to be aligned to this list. |
| `profiles` triggers | `cricket_cv_hide_on_dob`, `on_profile_created`, `profiles_guard_dob_confirmation`, `profiles_protect_role`, `profiles_updated_at` | Baseline must include equivalents or the seed will not exercise DOB guard behaviour. |
| `profiles` RLS | On, not forced. Policies: "Users can insert own profile" (INSERT, check `auth.uid() = id`), "Users can update own profile" (UPDATE), "Users can view own profile" (SELECT), "profiles: read own" (SELECT, authenticated) | Baseline currently has a single FOR ALL policy: replace with these four. |
| `profiles` grants | `authenticated`: REFERENCES, SELECT, TRIGGER only (no table-level INSERT/UPDATE); `anon` the same; `service_role` all | **Baseline wrongly grants SELECT, INSERT, UPDATE to authenticated.** Correct it, and check column-level grants in the full dump before relying on this. |
| Default grants | `postgres` (and `supabase_admin`) default privileges give `anon`, `authenticated`, `service_role` all table, sequence and function privileges in `public` | New tables in staging get the same by default; do not narrow. |
| Extensions | `pgcrypto`, `uuid-ossp`, `plpgsql`, `pg_stat_statements`, `supabase_vault` | Enable the first two in staging; the others are platform-provided. |
| Migration ordering | 150 applied; names match the repository exactly except that production lacks `junior_feature_data_boundary` (not applied, as intended) and applied `private_session_videos` twice (`20261124000002`, `20261125213509`). Several later migrations were applied with real timestamps (for example `20261227120628` for `20261227000005_awin_live_offers`) | Ordering by name is consistent. Staging should apply by repository filename order. Version numbers will differ from production; this is expected. |
| RLS on the seven safeguarding tables | One own-row policy each; RLS not forced | See PRODUCTION_GRANTS_VERIFICATION.md section 8. |

Still unverified (needs the schema-only dump): table and column definitions beyond `profiles`, constraints, indexes, functions other than the two named, view definitions, policies on other tables, storage bucket definitions.
