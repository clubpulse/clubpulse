# Scores conversion audit (Phase 1.1)

Status: **genuine inconsistency found. Owner decision required. No rates, balances, redemption or payment logic were changed.**

Method: source inspection of the repo at the V7 branch (includes Rewards V1 from #364). Production database rows (`scores_per_pound` values, wallet balances) were **not** read, so which rate is live for real clubs is unverified.

## Two units are in use for the same quantity (Scores per £1)

| Where | Rate | Source |
|---|---|---|
| Rewards benchmark, wallet, Play panel ("Worth £x"), rules panel, gift-card fallback, merchant wallet label, nav helper text, Expo wallet card | 100 Scores = £1 | `src/lib/types/scores.ts` `SCORES_PER_GBP = 100`; asserted in `scores-engine.test.ts` |
| Checkout / Scores Pay | 500 Scores = £1 | `src/lib/payments/pricing.ts` `SCORES_PER_POUND = 500`; `payments-pricing.test.ts` |
| Club fee offsets, charity | per-club DB value, default 500 | migration `20261111000001_scores_rate.sql` (earlier migrations defaulted to 1000, then 1 Score = 1p) |
| Cash-out SQL | 500 Scores = £0.80 (0.0016 per Score) | same migration |
| Merchant wallet page copy | "100 Scores = £0.80" | `merchant-wallet/page.tsx` using `cashoutPence(SCORES_PER_GBP)` |
| Gift cards (Rewards V1) | £5 = 500, £10 = 950, £25 = 2200 | migration `20261227000002_rewards_v1_earning_redeeming.sql` (100 per £ at lowest tier) |
| Public marketing, pricing, Scores pages, FAQ (before Phase 1.1) | 500 Scores = £1 | removed in Phase 1.1 |

## Conclusion

This is not two different units. Both are "Scores per £1" and they disagree by 5x across money paths: a wallet showing "Worth £12.50" for 1,250 Scores (100 per £) would be £2.50 at the checkout rate (500 per £). The cash-out SQL (500 Scores = £0.80) disagrees with the merchant wallet label (100 Scores = £0.80). `FeeSettingsForm` seeds new rows from the TS constant (100) while the DB default is 500.

## What Phase 1.1 did

- Removed every public "500 Scores = £1" claim and the homepage "Worth £2.50" tile (replaced with Scores and Sessions). No conversion is published.
- Left all constants, migrations, balances, redemption and payment logic untouched.

## Escalation (owner approval needed)

1. Decide the single platform rate (100, 500 or tiered) and whether gift-card tiers are the intended redemption schedule.
2. Confirm production `scores_per_pound` values and any balances that were earned or displayed under a different rate.
3. Then align TS constants, SQL, UI labels, native app and tests in one reviewed change, with a migration plan that does not alter existing balances without approval.

Not reviewed: production data, Square/Stripe-side amounts, legal wording of terms.
