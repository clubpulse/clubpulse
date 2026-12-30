# RC2-A: financial reconciliation and migration verification

Scope: the three local migrations and the code that uses them. **Nothing was run against Supabase, production or any shared database.** All SQL below ran on a throwaway local PostgreSQL 16 database (`rc2a_scratch`, now disposable) with synthetic data (clubs "Synthetic CC One/Two/Three", `@example.test` users).

## Migrations reviewed or prepared
| Migration | State | Purpose |
|---|---|---|
| `20261229000001_scores_standard_rate_100.sql` (RC1) | Reviewed; unchanged | Scores Pay 1p per Score; cash-out 0.008 (floor, 20% margin); `scores_cashout_requests` audit table |
| `20261229000002_scores_pack_price_500.sql` (RC2) | New, local only | Catalogue price column to GBP 5 per 500 (informational) |
| `20261229000003_charity_fee_offset_default_100.sql` (RC2) | New, local only | Column defaults 100; no row rewritten |

RC1 review: correct and safe as written. Notes: it does not validate `p_scores_amount > 0` (the audit table's `CHECK (scores_amount > 0)` makes a non-positive request fail and roll back the whole call, verified: a request for -500 left balances untouched); the 500-Score minimum lives in the API route (zod `min(500)`), not in SQL; service role only.

## Method and environment
Real repository migrations were applied in order to the scratch database after minimal stubs (roles `anon`, `authenticated`, `service_role`, `auth.users`, `auth.uid()`, `clubs`, `club_members`, `is_club_admin`): `20260928000003`, `20261024000016`, `20261024000021`, `20261104000002`, `20261111000001`, `20261115000001`, then the three above. All applied without error. **This is not a production-equivalent schema**: other tables, triggers, extensions, grants and policies of the real project were not present, and the real migration history table was not consulted.

## Results

| Check | Result |
|---|---|
| Apply RC1 + two new migrations to seeded data | Applied cleanly (each in one transaction, `-1`) |
| Historical preservation | md5 checksums of charity settings, fee settings, purchases, merchant wallets (including `pending_cashout = 3333`), player wallets, club pools and pack quantities identical before and after: **no diff** |
| Override preservation | Seeded overrides 250, 500, 750, 100 unchanged; a row inserted without the column now gets 100 |
| Idempotence | Re-applying 0002 and 0003 changes nothing (checksums stable) |
| Pack catalogue | Prices 2,500 / 5,000 / 10,000 / 25,000 / 50,000 pence; quantities unchanged; purchase rows unchanged |
| Cash-out rounding | 1 Score: gross 1, margin 1, net 0; 7: 7/2/5; 99: 99/20/79; 501: 501/101/400; 1,234: 1,234/247/987; 99,999: 99,999/20,000/79,999. Net = floor(0.8 x gross); gross - margin = net for every row |
| Cash-out audit records | One `scores_cashout_requests` row per request with `scores_per_gbp = 100`; wallet movement equals the sum of requests |
| Insufficient balance | `insufficient_balance` returned, no row, no movement |
| Concurrency (two parallel sessions, balance 200,000, each requesting 150,000) | Exactly one succeeded; the other got `insufficient_balance` (row lock); balance 50,000, pending 150,000, one audit row |
| Scores Pay | 400 Scores: fee 20, net 380, `gbp_pence` 400, payer 1,000 to 600. Duplicate session: `session_already_used`. Insufficient: `insufficient_balance`. Expired: `session_expired`. Two parallel calls on one session: one succeeded, one `session_already_used`. Totals reconcile (payer 1,000 to 500; merchant 380 + 95 = 475) |
| Pack credit (`credit_scores_pack`) | `payment_not_succeeded` while pending or in `review`; two parallel credits credited once (`already_credited`); pool 2,500 to 7,500 for one 5,000 pack |
| Service-role permissions | `anon` and `authenticated` get permission denied on `request_scores_cashout`, `process_scores_payment`, `credit_scores_pack` and on `scores_cashout_requests` |
| Append-only audit | `service_role` can SELECT and INSERT `scores_cashout_requests` but UPDATE and DELETE are denied |
| RLS | After a blanket `GRANT SELECT ... TO authenticated` (what a Supabase default-privileges setup may do), `scores_cashout_requests` returned 0 rows for `authenticated` (RLS enabled, no policy). A club admin saw only own purchases and wallet; a non-admin saw none |
| Fee offset on an existing 500 row | 1,000 Scores gave GBP 2.00, i.e. the stored rate still governs; no rate is applied retroactively |
| Pack webhook logic | Unit-tested (not SQL): amount, currency and Scores must match the purchase row |

## Not tested here (limits)
- Any production-equivalent schema, extensions, Supabase Auth, real grants and default privileges, real RLS policies on every table, triggers such as the wallet ledger trigger.
- `redeem_reward` and the Tremendous RPCs on the scratch database (covered by mocked unit tests only).
- Load, long-running concurrency, and failure of the Stripe webhook retry sequence against a real Stripe.
- Real Stripe Checkout, real payments, real gift cards and real cash-outs (none attempted).

## Queued cash-outs: rate at submission (brief section 7)
The wallet stores **only an aggregate** `pending_cashout`; no request row, amount or timestamp existed before `scores_cashout_requests`. Two functions have shipped: `20261104000002` (0.008 net per Score) and `20261111000001` (0.0016). Which governed a given queued Score depends on **when `20261111000001` was applied in production, which the repository cannot establish** (the repository history available is a single squashed commit dated 2026-12-09, and the migration table records versions, not apply times). Therefore **no queued cash-out has an established rate**. Do not revalue any.
- Exposure bounds per queued Score: GBP 0.0016 to GBP 0.008 net. For total queued Scores Q: lower GBP 0.0016 x Q, upper GBP 0.008 x Q.
- Read-only evidence the owner can use to place each club's requests: (a) `SELECT date_trunc('day', created_at), round(sum(gbp_pence)::numeric/nullif(sum(scores_amount),0),3) FROM scores_payments GROUP BY 1 ORDER BY 1;` (the day the ratio moved from about 1.0 to about 0.2 is when the new functions went live, if payments occurred around it); (b) `SELECT club_id, pending_cashout, updated_at FROM merchant_wallets WHERE pending_cashout > 0;` (last wallet touch, imprecise); (c) the club's own cash-out confirmation or message and the platform's payout instructions.
- Status for every queued request: **Requires owner action**.

## Reconciliation after the owner applies the migrations (later, not now)
1. Before: count and sums of `merchant_wallets`, `scores_payments`, `creds_wallet`, `scores_pack_purchases`, both settings tables. After: identical.
2. `scores_cashout_requests`: for each row `gross_pence - margin_pence = net_pence` and `net_pence = floor(scores_amount * 0.8)`; `sum(scores_amount)` since go-live equals the rise in `pending_cashout` since go-live.
3. `scores_pack_purchases` created after go-live: `price_pence = scores_amount`; rows created before keep their own ratio (150 per 500 or whatever was paid).
4. Pack purchases in `review` status: each needs a manual look at Stripe and either refund or manual credit by the owner.

## Reverting
Reverting the SQL function definitions (RC1 rollback file, and the two rollback files here) restores earlier **definitions only**. It does **not** reverse any financial activity that occurred under the new ones: payments, cash-outs, purchases and donations recorded after go-live stay recorded at the rate and price in force at the time. A transaction created under a new definition must be reconciled by hand, not by reverting.
