# RC1-B: Scores commercial correction report

Status: implemented locally and unit-tested. Nothing is deployed, no migration has been applied, no production data was read. Not verified on a device, in a browser against production, or with real payments.

## Owner decisions applied

| Decision | Implemented | Verified by |
|---|---|---|
| Standard conversion 100 Scores = £1 | `SCORES_PER_GBP` stays 100; `pricing.ts SCORES_PER_POUND` now equals it (single source) | `rc1-scores-standard-rate.test.ts`, `payments-pricing.test.ts` |
| Gift cards use explicit face values | `src/lib/rewards/face-value.ts`; used by `redeemGiftCard` and the legacy Tango route; no inferred fallback; rejects before any debit | `rc1-gift-card-face-value.test.ts` (route covered by the shared validator only, see gaps) |
| Charity and fee-offset defaults retained | Not touched | Migration test asserts no change |
| Club cash-out keeps 20% margin, gross/margin/net disclosed | `cashoutQuote()`, API returns `gross_pence`, `margin_pence`, `gbp_pence` (net); merchant wallet page now has a Review step then Confirm | Unit tests; page not exercised in a browser |
| Club-funded packs retained, wording corrected | "Never sold" copy replaced with "players cannot buy them; a club can fund packs"; pack prices, quantities, handlers unchanged | Copy search; no pack test changes |
| Do not revalue queued or historical cash-outs | New migration touches no existing row | SQL test plus scratch-database run |

## Code changes

- `src/lib/payments/pricing.ts`: `SCORES_PER_POUND = SCORES_PER_GBP`. Effect: checkout Scores discounts change from 500 to 100 Scores per pound (so the same Scores now buy five times the discount). This is the direct consequence of the standard-rate decision and is the largest behavioural change in this stream.
- `src/lib/types/scores.ts`: `cashoutQuote()`; comment clarifying the constant is not the charity, fee-offset, reward or earning rate.
- `src/app/api/scores/cashout/route.ts`, `src/app/(dashboard)/merchant-wallet/page.tsx`: disclosure and confirmation. Eligibility (minimum, balance, club admin, unlocked) is unchanged.
- `src/app/api/scores/redeem-gift-card/route.ts`, `src/lib/rewards/redeem.ts`: face-value validation.
- Copy: `features/scores/page.tsx`, `SupportPages.tsx`, `AcademyPage.tsx`, `scores/page.tsx`, `scores-rules` admin, `PricingView.tsx`, `FaqAccordion.tsx`, `BookCoach.tsx`, `Pillars.tsx`, `PillarPage.tsx`, `FrontDoors.tsx`, `for-players/page.tsx`, `ScoresPacksPanel.tsx` (face value now uses the constant), `subscription.ts` comment.
- Migration (local, review only): `supabase/migrations/20261229000001_scores_standard_rate_100.sql`. Restores Scores Pay to 1p per Score and cash-out to 0.008 per Score, adds `scores_cashout_requests` (RLS on, service role only). Syntax and behaviour were tested on a throwaway local Postgres with stub tables (501 Scores gave gross 501p, margin 101p, net 400p).

## Test changes (all deliberate)

| Test | Change | Reason |
|---|---|---|
| `payments-pricing.test.ts` | `scoresUsed` 1500 to 300; balance case discount 100 to 500 and total 900 to 500; "converts 500 Scores to one pound" replaced with 100-rate assertions; combined-order test discount 100 to 500, total 1399 to 999; ordering test 50p/669 to 250p/469 | Standard rate 100 |
| `phase11-commercial-characterisation.test.ts` | `SCORES_PER_POUND` expectation 500 to 100; SQL test relabelled as the historical migration | Characterisation was written to be updated by this decision |
| New: `rc1-scores-standard-rate.test.ts`, `rc1-gift-card-face-value.test.ts` | Added | Coverage |

## Items NOT changed, reported for owner decision

1. Homepage and pricing copy in `src/components/v6/*` still says "500 Scores = £1" (`site-content.ts`, `pricing.template.tsx`, `home.template.tsx`, `HomeV6.tsx`, `scores.template.tsx`, `pages-logic.ts`). Protected; contradicts the standard.
2. `src/lib/ai/companion.ts` prompt says "500 Scores = £1". AI prompts are not to be edited.
3. Charity and fee-offset: SQL defaults remain 500 per pound (`club_fee_settings`, `charity_settings`) while TypeScript fallbacks and the fee-offset form prefill use 100. Retained and documented; a club with no settings row sees different figures in the form than the SQL RPC applies. Distinction: the standard rate is the player-facing value of a Score; charity and fee-offset rates are club-configured conversion settings.
4. Club-funded pack economics: a club pays £1.50 per 500 Scores (`SCORES_PACK_MARKUP` 1.5, `SCORES_PER_PACK_UNIT` 500) while 500 Scores now has £5 face value in checkout and £4 net cash-out value. The club could in principle buy packs at £1.50 and cash out £4 net. Pack prices were not changed. Needs an owner decision on eligibility or pricing before any club-funded pack is sold.
5. Legacy Tango route and `redeem_reward` RPC remain; only validation was added.
6. `src/lib/awin/index.ts` "50 Scores = £1" is an earning-rate comment, left alone.
7. Production state of `20261111000001` and the Rewards V1 migration is unverified (see the exposure report).
8. The cash-out API and database figure: if the new migration is not applied but this code is deployed, the database still returns the 0.0016 net and the API logs a mismatch warning. Deploy the migration with the code.

## Gaps

- The legacy Tango route has no route-level test; it shares the validator tested directly.
- The merchant wallet confirmation step was not exercised in a browser here.
