# Commercial and content discrepancies (Phase 04B)

Read-only check of published figures against the implementation. **Nothing was changed.** These are for the owner to resolve; none is resolved silently, and no published figure was edited.

## Verified as consistent
| Published claim | Where published | Implementation evidence |
|---|---|---|
| 500 Scores = £1 | Pricing, Scores, FAQ, role pages, `scoresVals` | `src/lib/payments/pricing.ts` `SCORES_PER_POUND = 500`; migration `20261111000001_scores_rate.sql` sets `club_fee_settings` and `charity_settings` `scores_per_pound` default to 500 |
| 5% SHIFTUP fee on coach sessions | FAQ, Coaches page | `MARKETPLACE_FEE_PERCENT = 5` and `feeBreakdown()` in `src/lib/payments/pricing.ts`; `APPLICATION_FEE_PCT = 0.05` in `src/lib/stripe/client.ts` |
| Coach pays by default; 50/50 or payer-pays options | FAQ | `DEFAULT_FEE_MODE = 'coach_100'`, `FEE_MODES` |
| £10 minimum coach price | FAQ | `COACH_MIN_PRICE_PENCE = 1000` |

## Discrepancies found (not changed)
1. **Stale Scores rate constant.** `src/lib/types/scores.ts` still declares `SCORES_PER_GBP = 100` ("100 Scores = £1", a "V1 Rewards benchmark"). It is used by `PlayPanel.tsx`, `WalletSummary.tsx`, `FeeSettingsForm.tsx` (initial value) and the gift-card redemption fallback in `app/api/scores/redeem-gift-card/route.ts`. In-app wallet text may therefore show 100 Scores = £1 while the public site and `payments/pricing.ts` say 500. The published 500 figure matches the newer constant; the older one needs an owner decision.
2. **Charity default fallback.** `src/lib/actions/charity.ts` falls back to `scores_per_pound: 1000` when no row exists, while the migration default is 500.
3. **"Never sold" versus Scores packs.** Public copy says Scores are never sold. `src/lib/types/subscription.ts` defines Scores Packs "sold at £1.50" per 500 Scores to clubs. Whether club packs contradict "never sold" is a wording and policy decision.
4. **Cash-out margin.** `CASHOUT_MARGIN = 0.2` (SHIFTUP keeps 20% when a club cashes out Scores through Scores Pay) is not mentioned in public Scores copy.
5. **Juniors and Wellness.** Safeguarding copy says wellness and soreness tracking are never shown on junior accounts, while the Players page describes Wellness. Whether juniors can see Wellness is an open owner question.
6. **Duplicate routes.** `/for-clubs` redirects to `/pricing?tab=clubs`, `/for-players` to `/roles/players`, `/players/*` to `/pillars/*`, `/features/scores` to `/scores`, `/features/ai-coach` to `/pillars/analysis`. The old page files for those routes still exist but cannot render. Their copy (for example "weekly cap starts at 300 Scores", club-side Scores rule overrides) is not shown anywhere on the live site now. Not removed or changed.
7. **Stripe versus Square wording.** Public copy refers to Square UK checkout; payment code under `src/lib/stripe` is Stripe Connect for coaching. Not verified which processor handles which flow.

No unverified commercial claim has been added to any page. All commercial copy on the new pages is carried over verbatim from the existing templates and view-models.
