# Public schema access inventory

Built by applying every file in `supabase/migrations` to a scratch Postgres and reading the catalogs.

- 167 tables, all with RLS on. 6 views. 110 functions (about 45 are pgcrypto).
- 31 tables had RLS on and no policy. 29 are server-only and now explicit deny-all: no grant for `anon` or `authenticated`, reached only with the service-role key. `community_notifications` and `game_plays` also get an owner-only SELECT policy.
- Views: `active_consents`, `finance_club_summary`, `ground_pitch_history`, `mood_performance_correlation` are `security_invoker = true`. `public_profile_cards` and `club_scores_leaderboard` stay owner views on purpose (see `20261125000001_view_rls_followup.sql`).
- Functions: our own functions without a fixed `search_path` now have `public, pg_temp`.

## Open items for the server-side authorization part

SECURITY DEFINER functions that `authenticated` can still call and that do not check the caller inside the function:
`award_badge`, `calculate_pulse_score`, `recalculate_form` (called with the user's client from `lib/actions/badges.ts`, `pulse-score.ts`, `form.ts`). Each server action must check the caller's role and club before calling them.
