# RC2-A: club-funded Scores pack pricing, GBP 5 per 500 Scores

Status: **Implemented and verified locally** (unit tests with mocked Stripe and Supabase; SQL on a throwaway local Postgres). **Not applied or deployed anywhere.** No live Stripe product or price was read or changed. No real payment was made.

## Decision implemented
Future club-funded packs cost GBP 5 per 500 Scores, i.e. 500 pence per 500 Scores, 1p per Score. Existing pack quantities are unchanged (2,500 / 5,000 / 10,000 / 25,000 / 50,000). Resulting prices: GBP 25 / 50 / 100 / 250 / 500. Previously GBP 7.50 / 15 / 30 / 75 / 150 (GBP 1.50 per 500).

## Purchase-path audit (every path found)

| Path | File | Finding | Action |
|---|---|---|---|
| Catalogue list (public API) | `GET /api/club/scores-packs` via `listScoresPacks` in `src/lib/stripe/scores-packs.ts` | Returned catalogue `price_pence` as stored | Now returns the server-derived price; a pack that cannot be priced is not offered |
| Club admin screen | `getScoresPacksForClub` in `src/lib/admin/club-service.ts`, `ScoresPacksPanel` | Showed catalogue price | Now shows the server-derived price. Panel needed no change (it renders `price_pence`) |
| Pack selection and checkout request | `POST /api/club/scores-packs` | Body is `club_id` and `pack_id` only; role check `club_admin`; **self checkout is off unless `CLUB_SELF_CHECKOUT=on`** (production state of that flag not read) | No change. A test asserts the route never reads a price, quantity or Scores amount from the body |
| Checkout session creation | `createScoresPackCheckout` | Charged `scores_packs.price_pence` from the database | Now derives price from the pack's `scores_amount` (`src/lib/scores/pack-pricing.ts`); refuses amounts that are not whole multiples of 500 before any purchase row or session exists. Inline `price_data` is used, so there is **no Stripe product or price object to change** |
| Purchase record | `scores_pack_purchases` insert | Wrote catalogue price | Now writes the derived price and the pack's Scores amount |
| Payment confirmation | `handleScoresPackPurchase` in `src/lib/stripe/webhook-handlers.ts` | Marked succeeded and credited without comparing what Stripe collected to the purchase | Now compares `amount_total`, currency and Scores metadata to the purchase row. A mismatch is **not credited**, the purchase is set to `review` and an error is logged |
| Scores allocation | RPC `credit_scores_pack` | Credits `scores_amount` from the purchase row once (idempotent, row-locked, service role only) | No change. Verified: concurrent calls credit once; `pending` and `review` are never credited |
| Receipts | None in the app | Stripe sends receipts according to the Stripe account settings (not read) | Report only |
| Provider integration | Stripe Checkout only. Square is not used for packs | n/a | n/a |
| Public information | `src/app/features/scores/page.tsx`, site copy | No pack price is published in non-protected public pages. Dev-preview mock screens carry old figures but are excluded from the release build | None |
| Historical purchases | `scores_pack_purchases` | Rows keep the price paid | Never touched (verified by checksum before and after migration) |

## Server authority
Price = `scores_amount / 500 * 500` pence, computed on the server. The browser supplies only `club_id` and `pack_id`. The catalogue price column is informational and is never charged, so the code is correct whether or not the catalogue migration has been applied (no deployment-order hazard, no window in which a stale catalogue row can be sold at the old price).

## Pending checkout transition policy (implemented where code allows)
- A session already created keeps its purchase row at the price it was created at. The webhook compares Stripe's amount to **that row**, never to the new rule, so an in-flight old-price session completes at its old price and is credited its original Scores. It is not silently repriced and not rejected.
- Every **new** session uses GBP 5 per 500 and has `expires_at` one hour ahead (Stripe minimum is 30 minutes), so an old-price session cannot be completed days later. Sessions created before this release use Stripe's default 24 hour expiry, so the longest an old-price session can remain payable after cut-over is 24 hours.
- Expired sessions are already handled (`checkout.session.expired` sets the pending purchase to `failed`).
- Owner action at cut-over: list pending purchases (query in the cut-over plan), let them complete or expire, and do not edit them. Approve explicitly if any should be cancelled.

## Prepared for review, not applied
- `supabase/migrations/20261229000002_scores_pack_price_500.sql`: updates `scores_packs.price_pence` for active packs that are whole multiples of 500. Touches no purchase, pool, wallet or quantity. Idempotent. Rollback: `ROLLBACK_scores_pack_price_500.sql` in this folder.
- Provider configuration: **none required** (inline price data). If the owner later wants fixed Stripe Price objects, the owner creates them in the Stripe dashboard and the code would reference their ids through configuration; that is not part of RC2.

## Economics and the decision needed on larger packs
- Every pack is exactly 1p per Score. There is **no volume discount**: the largest pack costs the same per Score as the smallest. Confirm this is intended, or state the discount.
- Price now equals face value at the standard rate (500 Scores = GBP 5 face). If pack Scores could reach a cashable club wallet, the 20% cash-out margin means a club would recover GBP 4 for GBP 5 paid, so there is no arbitrage. Any volume discount deeper than 20% would reopen the earlier loop **if** pack Scores were ever cashable (today they are not; see provenance report). A discount up to 20% is arbitrage-safe on that test alone.
- Stripe processing fees apply to each pack payment (the rate on the account was not read; do not assume). A fixed per-transaction element weighs more on the smallest pack; the margin per pack is price minus Stripe fees, with no other cost recorded in the repository.
- Important finding: `clubs.scores_pool_balance` is credited by a pack purchase but **nothing in the repository debits it or awards Scores to members from it** (`award_scores` does not touch it, despite the column comment). A club currently pays for a counter. The "fund Scores packs for your members" promise on the club screen has no implemented consumer. This is a product gap for the owner, not a pricing defect. It is also why self-checkout being off is prudent.

## Tests added (all new; no existing test weakened)
`src/__tests__/rc2-pack-pricing.test.ts` (16 tests): price rule; unsellable amounts; stale catalogue price ignored; quantity preserved; no purchase or session for an unpriceable pack; one hour expiry; listing shows server price; route never reads client price; matching payment credited once; an old-price session completes at its own price; amount, currency, Scores-amount and unknown-purchase mismatches are not credited and are flagged for review; catalogue migration touches only catalogue prices.
