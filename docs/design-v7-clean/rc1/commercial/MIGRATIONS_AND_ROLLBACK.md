# RC1-B: proposed migration and rollback

## Migration (review only, not applied anywhere)

`supabase/migrations/20261229000001_scores_standard_rate_100.sql`

1. Creates `scores_cashout_requests` (RLS enabled, no policies, `service_role` select/insert only).
2. Replaces `process_scores_payment` with `SCORES_TO_PENCE := 1` (new payments only).
3. Replaces `request_scores_cashout` with `CASHOUT_RATE := 0.008`, records each new request, and returns `gross_pence`, `margin_pence`, `gbp_pence` (net).

It deliberately contains no UPDATE of balances, ledgers, pending cash-outs, charity settings or fee-offset settings, no DROP, and no change to prices, tiers or earning rates. Eligibility and the net rounding (floor) are unchanged.

Tested only on a throwaway local Postgres with stub tables: it applies cleanly, and 501 Scores gives gross 501p, margin 101p, net 400p. Security-definer, history and migration-name tests pass.

## Order of deployment

Apply migration and deploy code in the same window (code works either way but logs a mismatch warning if the database still uses 0.0016). Before applying: owner runs the read-only queries and decides on every queued cash-out.

## Rollback

`docs/design-v7-clean/rc1/commercial/ROLLBACK_scores_standard_rate_100.sql` (kept out of the migrations directory so it can never run automatically). It restores the two function definitions from `20261111000001` sections 2 and 3 and keeps `scores_cashout_requests` as an audit record. Because no existing data is modified, there is nothing to restore.

If the code is rolled back but the migration is not, cash-outs continue to work; the page simply lacks the breakdown fields.
