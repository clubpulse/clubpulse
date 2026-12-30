# RC1-B: Financial exposure and reconciliation

No production data was read or copied. Figures below are formulas and clearly labelled illustrations, not production values. The owner runs the queries in a read-only session.

## Valuation under each rate

| | Old SQL (20261111000001) | Standard (this RC) |
|---|---|---|
| Scores Pay gbp_pence recorded per Score | 0.2p | 1p |
| Cash-out net per Score | 0.16p | 0.8p |
| Checkout discount per Score | 0.2p | 1p |

Illustration only (not production data): 10,000 Scores is £20.00 gross and £16.00 net... at 500 per pound; and £100.00 gross and £80.00 net at 100 per pound. The old cash-out also differed from the old Scores Pay record, so a club could see £0.20 per Score recorded but receive £0.16.

## Liabilities to quantify (read-only)

1. Club merchant wallet balances: `SELECT count(*), sum(scores_balance), sum(pending_cashout), sum(lifetime_received) FROM merchant_wallets;` Exposure at the standard rate: sum(scores_balance) x 0.008 pounds net on cash-out.
2. Queued cash-outs: `SELECT club_id, pending_cashout, updated_at FROM merchant_wallets WHERE pending_cashout > 0 ORDER BY updated_at;` The wallet holds an aggregate only. There is no per-request row or stored amount before `scores_cashout_requests`. The rate at submission cannot be derived from the database; it depends on whether `20261111000001` was applied and when. **Owner review required for every queued cash-out.** Do not auto-revalue.
3. Which rate was live: `SELECT version, name FROM supabase_migrations.schema_migrations WHERE version IN ('20261104000002','20261111000001','20261229000001');` and the function source: `SELECT pg_get_functiondef('public.request_scores_cashout(uuid,integer)'::regprocedure);` (look for 0.008 or 0.0016).
4. Scores Pay history: `SELECT date_trunc('day', created_at) d, sum(scores_amount) scores, sum(gbp_pence) pence, round(sum(gbp_pence)::numeric/nullif(sum(scores_amount),0),3) pence_per_score FROM scores_payments GROUP BY 1 ORDER BY 1;` A change from about 1.0 to about 0.2 shows when the 500 rate took effect. Historical rows are not rewritten.
5. Player Scores liability: `SELECT count(*), sum(flexi_balance) FROM creds_wallet;` at 1p per Score for checkout discounts, 100 Scores for a £1 gift card tier in the best case (tiers 500/950/2,200 for £5/£10/£25).
6. Club-funded packs: `SELECT * FROM scores_pack_purchases` (table name per `src/lib/stripe/scores-packs.ts`) to sum Scores sold and money received; compare with face value at standard rate (see pack concern below).
7. Gift cards: `SELECT status, count(*) FROM reward_redemptions GROUP BY 1;` and check no row is `pending`/`tango_pending` without an order.
8. Charity and fee-offset rows: `SELECT scores_per_pound, count(*) FROM charity_settings GROUP BY 1;` same for `club_fee_settings`. Report only.

## Reconciliation after applying (owner, later)

- Row counts of `merchant_wallets`, `scores_payments`, `creds_wallet` and their sums must be identical before and after (the migration changes functions and adds one table).
- `scores_cashout_requests` sum(scores_amount) must equal the increase in `pending_cashout` since the migration.
- For every new request: `gross_pence - margin_pence = net_pence` and `net_pence = floor(scores * 0.8)`.

## Pack sustainability concern (not changed)

Club pays £1.50 per 500 Scores. At 100 Scores = £1, 500 Scores = £5 face value. Cash-out value to a club that receives them through Scores Pay is £4 net. If Scores purchased by a club can reach a wallet that is cashable, each pack unit has a £1.50 cost and up to £4 cash value. Owner decision needed on whether pack Scores are cashable, or whether pack price should move. No change made.

## Rollback

See `MIGRATIONS_AND_ROLLBACK.md`.
