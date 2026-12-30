# RC2-A: coordinated financial cut-over and recovery plan

For owner review. **Nothing here has been executed.** No migration was applied to any real database, no production configuration was read or changed in this stream, and no deployment or provider change was made. Every step below is an owner action at release time.

## What changes together
| Layer | Change | Depends on the others? |
|---|---|---|
| Database | `20261229000001` (Scores Pay 1p per Score, cash-out 0.008 with audit table), `20261229000002` (catalogue price column), `20261229000003` (settings defaults) | The money functions are the truth for Scores Pay and cash-out; the other two are informational |
| Code | Standard rate 100, gift-card face values, cash-out disclosure (RC1); pack price derived on the server, webhook amount checks, charity fallback (RC2) | Pack pricing needs **no** database change. Cash-out disclosure tolerates an old database (it uses the database figure and logs a warning) |
| Payment provider | **None.** Checkout uses inline price data; no Stripe product or price object changes; the Stripe webhook endpoint and secret are untouched | n/a |

## Inconsistent states to prevent
1. **Code first, database later:** the page quotes a cash-out net at 0.008 per Score while the database still pays at 0.0016, and Scores Pay records 0.2p per Score while the UI says 1p. The database figure is returned by the route, but the quote shown beforehand would **over-state** what a club receives. Avoid.
2. **Database first, code later:** the database pays 1p and 0.008 while old screens say 500 Scores = GBP 1 or quote 0.0016. Players and clubs are **under-quoted** for the short gap and nothing is over-promised. Preferred, with a short gap.
3. **Pack price:** because the server derives the price, there is no window in which a pack is sold at a stale price once the new code is live. Packs sold before then complete at the price on their purchase row.

## Recommended sequence (owner)
0. **Before the window (read-only).** Run the queries in the reconciliation document: wallet totals, queued cash-outs, pending pack purchases, charity and fee-offset distributions, redemptions by status. Record the numbers. Decide each queued cash-out (rate at submission is not established; see that document). Confirm that `CLUB_SELF_CHECKOUT` is not `on` (read the flag; pack self-checkout is meant to be off). Take a database backup or point-in-time marker.
1. **Quiet period.** Choose a low-traffic time. There is no cash-out or Scores Pay kill switch in the code; a deferred enhancement could add one. Without it the window is kept short and the two function replacements run in a single transaction each, so a call sees either the old or the new function, never a mixture.
2. **Pack purchases.** If self-checkout is on, the owner turns it off for the window (a configuration change the owner makes at that time, not now) and lets pending sessions finish: list `scores_pack_purchases WHERE payment_status = 'pending'`; sessions created before cut-over stay payable for up to 24 hours at their old price and are credited correctly; do not edit or cancel them without explicit approval. Turn self-checkout back on only after the code is live.
3. **Apply migrations** in the order `20261229000001`, `20261229000002`, `20261229000003`, each in its own transaction, then run the post-apply checks below.
4. **Deploy the application** (same window, within minutes).
5. **Post-deploy checks (read-only):** `pg_get_functiondef` shows `SCORES_TO_PENCE := 1` and `CASHOUT_RATE := 0.008`; the two settings tables' default is 100; pack catalogue prices are GBP 5 per 500; checksums of wallets, purchases and settings tables equal the pre-window figures; a non-production end-to-end check (below) was done before the window.
6. **Provider:** confirm in the Stripe dashboard (owner, read-only) that the webhook endpoint is healthy; no Stripe change needed.
7. **Re-enable** anything turned off in step 2.

## Non-production rehearsal (owner, before go-live)
In an authorised staging project built from the production schema: apply the three migrations, request a test cash-out for a synthetic club, buy a pack with Stripe test mode and test card numbers, send a pack webhook with a changed amount and confirm it lands in `review`, and confirm charity and fee-offset overrides persist. No real money.

## Transactions created after the migration
- **Cash-outs:** every new request has a `scores_cashout_requests` row with the rate and the gross, margin and net. Reconcile each against the wallet movement and the payout made.
- **Scores Pay:** `scores_payments.gbp_pence` equals Scores from the migration time. The column carries no rate marker, so record the go-live timestamp; earlier rows have 0.2 pence per Score (and are not rewritten).
- **Packs:** rows after go-live have `price_pence = scores_amount`; rows before keep what was paid. `review` rows are never credited automatically: the owner checks the Stripe payment and either refunds it or records a manual credit.
- **Charity and fee offsets:** each row stores its own pence value at the time; defaults changing does not touch it.

## Recovery
- **Code rollback only:** safe. The new migrations are compatible with the old code except the cash-out page loses the breakdown fields. Pack pricing reverts to the catalogue price column, which would then be GBP 5 per 500 if migration `0002` was applied: after a code-only rollback the catalogue still holds the new price, so no price confusion arises.
- **Database rollback (RC1 file, `ROLLBACK_scores_pack_price_500.sql`, `ROLLBACK_charity_fee_offset_default_100.sql`):** restores earlier function definitions, catalogue prices and defaults. It **does not reverse any financial activity**: payments, cash-outs, purchases and donations made after go-live remain recorded as they happened. These must be reconciled manually from the new tables and Stripe, and any customer-visible effect corrected through the normal refund or adjustment route with the owner's approval.
- **Stuck pack purchase:** a purchase paid but not credited (`review` or webhook outage): find it by `payment_status` and the Stripe payment intent, then the owner decides refund or manual credit. `credit_scores_pack` is idempotent, so retrying a genuine succeeded purchase is safe.
- **Do not** run any UPDATE on historical financial rows to "fix" a rate.

## Go and no-go checklist (owner)
- [ ] Queued cash-out decisions recorded for every club with `pending_cashout > 0`
- [ ] Backup or point-in-time marker taken
- [ ] Self-checkout state known and, if on, plan to pause
- [ ] Non-production rehearsal passed
- [ ] Migrations reviewed by the owner: `20261229000001` to `0003`
- [ ] Charity and fee-offset reconciliation list reviewed (no change is made by the migration)
- [ ] Communication prepared for clubs whose cash-out preview changes
