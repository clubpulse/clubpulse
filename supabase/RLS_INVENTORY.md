# Public schema access inventory

Built by applying every file in `supabase/migrations` to a scratch Postgres and reading the catalogs.

- 167 tables, all with RLS on. 6 views. 110 functions (about 45 are pgcrypto).
- 31 tables had RLS on and no policy. 29 are server-only and now explicit deny-all: no grant for `anon` or `authenticated`, reached only with the service-role key. `community_notifications` and `game_plays` also get an owner-only SELECT policy.
- Views: `active_consents`, `finance_club_summary`, `ground_pitch_history`, `mood_performance_correlation` are `security_invoker = true`. `public_profile_cards` and `club_scores_leaderboard` stay owner views on purpose (see `20261125000001_view_rls_followup.sql`).
- Functions: our own functions without a fixed `search_path` now have `public, pg_temp`.

## Server-only SECURITY DEFINER calls

`award_badge`, `calculate_pulse_score` and `recalculate_form` are SECURITY DEFINER and do not check the caller inside the function. `20261201000001_definer_execute_service_role.sql` revokes EXECUTE from PUBLIC, `anon` and `authenticated`, and grants it to `service_role` only. The server actions in `lib/actions/badges.ts`, `pulse-score.ts` and `form.ts` still check the caller (platform admin, club admin, or the player themselves where that action allows it), then call the function with `createAdminClient()`. Reads stay on the signed-in client. That migration is not applied to production until a human runs it after a backup. Checked in `src/__tests__/sql/definer-execute.sql`.
