# RC2-A: gift-card tiers, validation and sustainability

Tiers and Scores prices are **retained** (owner decision). No repricing. No real gift card was ordered. Provider cost is **unknown**: not recorded in the repository and not read from any provider account.

## Redemption paths audited

| Path | File | Face value source | Validation before debit or order | Test |
|---|---|---|---|---|
| Tremendous (current) | `redeemGiftCard` in `src/lib/rewards/redeem.ts` | `rewards_catalogue.gift_value_gbp` | `parseFaceValueGbp`; 422 before debit and before order | `rc1-gift-card-face-value.test.ts` |
| Tango (legacy route) | `POST /api/scores/redeem-gift-card` | `rewards_catalogue.tango_amount_gbp` | `parseFaceValueGbp`; 422 before the `redeem_reward` RPC and before any order; Tango fallback removed in RC1 | **new** `rc2-legacy-tango-route.test.ts` (route level, 10 tests) |
| Scratch-card gift prize (**gap found and fixed in RC2**) | `fulfilGiftCardPrize` in `src/lib/scratch/service.ts` | `rewards_catalogue.tango_amount_gbp` | Previously only a truthiness check then `Number(...)`, so a malformed text value reached the provider as NaN. Now `parseFaceValueGbp`; an invalid value fails the card with a note and places no order. Prizes are earned, not bought with Scores, so no Scores are debited on this path | **new** `rc2-scratch-gift-face-value.test.ts` (9 tests) |
| Admin manual queue | `src/lib/actions/gift-card-orders.ts`, `/admin/gift-cards` | `tango_amount_gbp`, display only (null when absent) | An operator orders by hand in the provider portal; nothing is ordered automatically and no value is inferred | none new |

Observation: the legacy route, when its Tango order fails, leaves the redemption as `tango_pending` and keeps the Scores held; it does not refund automatically (the Tremendous path does). It also only runs if the legacy catalogue column is populated. If the legacy path is not used in production the owner may retire it later; not changed.

## Tier economics at the standard rate (1p per Score)

| Card face value | Scores required | Standard value of those Scores | Promotional subsidy (face minus standard value) | Subsidy % of face |
|---|---|---|---|---|
| GBP 5 | 500 | GBP 5.00 | GBP 0.00 | 0% |
| GBP 10 | 950 | GBP 9.50 | GBP 0.50 | 5% |
| GBP 25 | 2,200 | GBP 22.00 | GBP 3.00 | 12% |

Source of tiers: seed in `supabase/migrations/20261227000002_rewards_v1_earning_redeeming.sql` (500 / 950 / 2,200 Scores for 5 / 10 / 25 pounds).

## Assessment
- **Intentional or error?** The tiers read as a deliberate volume incentive (a larger card needs proportionally fewer Scores), not an error: 950 and 2,200 are round, ascending discounts, and the seed comment states them as tiers. This is an inference from the file, not an owner statement. Treat as intentional promotion unless the owner says otherwise.
- **Provider cost (unknown).** Any provider fee or discount is not recorded in the repository. Treat cost as at least face value until the provider agreement is checked.
- **Processing cost.** No payment processing on Scores redemptions; operational cost only.
- **Exposure per tier when the player's Scores were earned for free:** cost to SHIFTUP is the card's face value (plus any provider fee), against Scores that cost nothing to earn. The subsidy column above is the extra over the standard conversion. Where the Scores were funded by a club (not currently possible, see provenance report) the club's payment would sit against it.
- **Formula for total exposure:** sum over redemptions of face value, plus fees. Run `SELECT r.slug, count(*) FROM reward_redemptions rr JOIN rewards_catalogue r ON r.id=rr.reward_id WHERE rr.status IN ('fulfilled','pending','tango_pending') GROUP BY 1;` and multiply by the face values. Not run.
- **Earning-side check:** no cap on gift-card redemptions per player is visible in the code reviewed (not verified exhaustively); the weekly earning cap in `award_scores` bounds how fast engine Scores accrue.

## Owner decisions
None required to keep the tiers. Confirm provider cost per card and whether a per-player redemption limit is wanted (deferred enhancement).
