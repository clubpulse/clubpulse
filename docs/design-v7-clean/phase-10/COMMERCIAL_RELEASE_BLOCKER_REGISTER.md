# Commercial release-blocker register (Phase 10)

Standalone register. Read-only investigation: **no commercial constant, calculation, price, fee, copy or test was changed.** Every item needs a separate owner decision before any change. Line numbers are from `design/shiftup-v7-clean` at `af08a314`. "Presentation" means the figure is displayed; "transaction" means the figure feeds a stored or charged amount.

This register reconciles and extends `docs/design-v7-clean/phase-04b/COMMERCIAL_AND_CONTENT_DISCREPANCIES.md` (seven items). Items 1 to 9 below map to those seven plus two further findings (the hard-coded 500 in `ScoresPacksPanel`, and the Wellness route check). Release status: none of the items below is verified against the production database, which this work did not read. Production flag and data state remain unverified.

## Summary

| # | Issue | Affects | Severity | Owner decision needed |
| --- | --- | --- | --- | --- |
| 1 | Two Scores rates: 500 per £1 (`pricing.ts`) and 100 per £1 (`types/scores.ts`, native `WalletCard`) | Presentation and transactions | Blocker | Which rate is authoritative; whether wallet, Scores Pay and cash-out follow it |
| 2 | Gift-card redemption falls back to the 100-per-£1 rate | Transaction (only when `tango_amount_gbp` is null) | Blocker | Remove or align the fallback; confirm every catalogue row has a face value |
| 3 | Charity and fee-offset fallbacks differ: 1,000, 100 and 500 | Transaction (only when no settings row exists) | High | One fallback value |
| 4 | Scores packs sold to clubs against "never sold" public copy | Presentation and policy | Blocker | Policy and wording |
| 5 | Club cash-out keeps 20 percent; not in public copy | Transaction, disclosure | High | Disclosure wording; rate |
| 6 | Joining bonus: 500 Scores hard-coded in three places | Presentation and transaction | Medium | Confirm 500 and the "£1" value |
| 7 | Square versus Stripe wording | Presentation | Medium | Wording by flow |
| 8 | "Annual (save 2mo)" | Presentation | Low | Wording |
| 9 | Junior Wellness: hidden in navigation, not blocked on the route or API | Policy and safeguarding | Blocker (safeguarding review) | Eligibility rule and enforcement |
| 10 | Hard-coded `500` in club Scores pool face value | Presentation | Medium | Use one named constant |

---

## 1. 500 Scores = £1 versus the 100-per-£1 constant

- **Files.**
  - 500: `src/lib/payments/pricing.ts:5` (`SCORES_PER_POUND = 500`), `:12` and `:13` (`scoresToPence`, `penceToScores`); migration `supabase/migrations/20261111000001_scores_rate.sql:15-18`; public copy `src/app/features/scores/page.tsx:128,181`, `src/components/v6/scores.template.tsx:21`.
  - 100: `src/lib/types/scores.ts:1-2` (`SCORES_PER_GBP = 100`, comment "V1 Rewards benchmark rate: 100 Scores = £1 (500 Scores = £5 in UK gift cards; 1 Score = 1p)"), `:9-11` (`scoresToPence`), `:14-16` (`cashoutPence`).
  - `src/lib/utils/format.ts:19` re-exports the **100-based** `scoresToPence`, so every `formatGBP(scoresToPence(n))` call uses 100.
  - Consumers of the 100 rate: `src/components/dashboard/WalletSummary.tsx:33` (text "100 Scores = £1" and the converted value), `src/components/play/PlayPanel.tsx:70`, `src/components/scores-admin/ScoresRulesPanel.tsx:107`, `src/app/(dashboard)/scores-pay/page.tsx:16,166,202`, `src/app/(dashboard)/merchant-wallet/page.tsx:13,231,309`, `src/components/fee-offset/FeeSettingsForm.tsx:18`, `src/app/api/scores/redeem-gift-card/route.ts:26,108`.
  - Native (read-only): `expo/components/WalletCard.tsx:8` (`gbp.format(scores / 100)`, comment "100 Scores = £1 (500 Scores = £5)") and `:23` (text "100 Scores = £1"). `expo/lib/rewardsV1.ts` states "Keep in step with src/lib/rewards/v1.ts" and has no rate constant of its own (`OFFER_UNLOCK_COST = 20` at `:43`). `expo/lib/iap.ts:10` states "Scores are NEVER sold directly."
- **Current behaviour.** The public site, pricing, checkout discount (`priceCheckout`, `pricing.ts:60`) and club fee settings use 500. The player wallet summary, play panel, Scores Pay, merchant wallet, cash-out and the native wallet card display and compute at 100.
- **Intended documented behaviour.** "500 Scores = £1" (phase-04b document, "Verified as consistent"; public pages above). The `types/scores.ts` header describes a different "V1 Rewards benchmark", so the two documents conflict.
- **Presentation or transaction.** Both. Display: wallet value and "100 Scores = £1" text. Transaction: Scores Pay and merchant cash-out amounts (`scoresToPence`, `cashoutPence` are used to derive money), and the gift-card fallback (item 2).
- **Potential financial impact.** Arithmetic only, assumptions stated: if 500 is intended, the wallet shows five times the intended value (for example 5,000 Scores shows £50.00 at 100 against £10.00 at 500). A merchant cash-out of 1,000 Scores computes at `floor(1000 * 100 / 100 * 0.8) = 800p` (£8.00) at 100, against 160p (£1.60) at 500 before margin. Whether any real money has moved at the 100 rate cannot be determined from the repository; it needs a review of production `scores_pay` and cash-out records.
- **Existing tests.** `src/__tests__/scores-engine.test.ts` "Scores rate › is 100 Scores to the pound (500 Scores = £5)" and "pays clubs 80% of face value on cash-out" **assert the 100 rate**. `src/__tests__/payments-pricing.test.ts:31-32` asserts `scoresToPence(500) === 100` (500 rate). The suite therefore pins both rates.
- **Recommended correction.** Decide one rate. If 500: change `types/scores.ts`, update `scores-engine.test.ts`, align `WalletSummary`, `PlayPanel`, Scores Pay, merchant wallet and `expo/components/WalletCard.tsx`, then review production balances and cash-outs. If 100 is a deliberate reward-wallet rate distinct from the checkout discount rate, publish that and stop calling both "Scores = £1".
- **Owner approval required.** Yes: commercial rule, finance and legal review. A native change also needs a new build.

## 2. Gift-card redemption fallback

- **Files.** `src/app/api/scores/redeem-gift-card/route.ts:108`: `reward.tango_amount_gbp ?? reward.creds_cost / SCORES_PER_GBP`. Column `tango_amount_gbp` added in `supabase/migrations/20261104000003_tango_gift_cards.sql:13`. Native: `expo/lib/rewardsV1.ts:5,51` (`GiftCardView.valueGbp`, `giftTitle`) reads the face value from the catalogue.
- **Current behaviour.** If a catalogue row has no `tango_amount_gbp`, the order amount is the Scores cost divided by 100. When the Tango API is not configured, the route records "Waiting for manual order" and does not use the figure (`:85-98`).
- **Intended behaviour.** Face value comes from the catalogue row. The fallback is labelled "app-wide rate" in the code comment.
- **Presentation or transaction.** Transaction (amount sent to the gift-card provider), but only for a row with a null face value.
- **Potential financial impact.** If a row lacks a face value and costs 2,500 Scores, the order is placed for £25.00 at 100 per £1, against £5.00 at 500 per £1: a five-fold difference per redemption, borne by SHIFTUP. Number of affected rows in production is unknown (not read).
- **Existing tests.** `src/__tests__/scores.redeem.test.ts` and `src/__tests__/rewards.v1.test.ts` exist; neither was found to cover the null-face-value fallback (not exhaustively checked).
- **Recommended correction.** Prefer failing the redemption when the face value is missing, or use the item 1 decision. Add a test for the null case. Audit `rewards_catalogue` for null `tango_amount_gbp`.
- **Owner approval required.** Yes.

## 3. Charity and fee-offset conversion fallbacks

- **Files.**
  - `src/lib/actions/charity.ts:48`: `{ scores_per_pound: 1000, is_enabled: true }` when no settings row exists.
  - `src/app/(dashboard)/charity/page.tsx:27`, `src/app/(admin)/admin/club/charity/actions.ts:34`, `src/app/(admin)/admin/club/charity/page.tsx:19,31`: fall back to `SCORES_PER_GBP` (100).
  - `src/components/fee-offset/FeeSettingsForm.tsx:18`: initial value `SCORES_PER_GBP` (100).
  - Migrations: original default 1000 (`20261024000016_fee_offsets.sql:6`, `20261024000021_charity.sql:42`); changed to 500 with `UPDATE ... WHERE scores_per_pound = 1000` (`20261111000001_scores_rate.sql:15-18`).
- **Current behaviour.** Three different values (1,000, 100, 500) depending on the code path, for a club with no settings row. Clubs with a row use their stored value (500 after the migration, unless an admin changed it).
- **Intended behaviour.** 500 (migration default).
- **Presentation or transaction.** Both: the donation value in pence is `scores * 100 / scores_per_pound` (`CharityCard.tsx:19`; migration `20261024000021_charity.sql:115`).
- **Potential financial impact.** For a club without a row, a 1,000-Score donation is valued at £1.00 (1,000 rate), £10.00 (100 rate) or £2.00 (500 rate) depending on which path displays it. Where the admin form saves a pre-filled 100 value, the club's stored rate becomes 100.
- **Existing tests.** No test found for the charity fallback. `src/__tests__/payments-pricing.test.ts` covers the 500 rate only.
- **Recommended correction.** One named fallback equal to the confirmed rate; make the admin forms pre-fill from it; add tests.
- **Owner approval required.** Yes.

## 4. Scores packs versus "never sold"

- **Files.** Public copy: `src/components/marketing/FrontDoors.tsx:36`, `src/components/marketing/PillarPage.tsx:74`, `src/components/marketing/Pillars.tsx:65`, `src/app/for-players/page.tsx:59`, `src/app/features/scores/page.tsx:128,181,243`; native `expo/lib/iap.ts:10`. Packs: `src/lib/types/subscription.ts:46-50` (`SCORES_PACK_MARKUP = 1.5`, `SCORES_PER_PACK_UNIT = 500`, comment "500 Scores = £1 face value, sold at £1.50"), `src/lib/stripe/scores-packs.ts`, `src/app/api/club/scores-packs/route.ts`, `src/components/club/ScoresPacksPanel.tsx`, menu entry `src/app/(admin)/admin/club/page.tsx:92` ("Buy Scores Packs"). Seeded packs: `supabase/migrations/20261115000001_club_subscriptions.sql:134-139` (for example 2,500 Scores for £7.50).
- **Current behaviour.** Clubs can buy Scores into a club pool through Stripe Checkout. Public pages say Scores are earned and never sold.
- **Intended behaviour.** Unresolved: the 04B document records this as a wording and policy question. The seeded prices are consistent with the 1.5 markup at 500 per £1 (£1.50 per 500 Scores).
- **Presentation or transaction.** Presentation (copy) and a real transaction (the club purchase is real). The constants `SCORES_PACK_MARKUP` and `SCORES_PER_PACK_UNIT` are declared but not referenced elsewhere in `src` (grep); the price comes from the `scores_packs` table.
- **Potential financial impact.** Misstatement risk rather than amount: a public "never sold" claim alongside a paid purchase route. Consumer-protection and App Store review exposure is for the owner and legal advisers; this register does not give legal advice.
- **Existing tests.** `src/__tests__/payments-subscription.test.ts` (subscription logic; not confirmed to cover packs).
- **Recommended correction.** Either word the public copy to say player Scores are never sold and clubs fund pools separately, or retire the route. Do not reword without sign-off.
- **Owner approval required.** Yes (policy, legal).

## 5. Club cash-out margin disclosure

- **Files.** `src/lib/types/scores.ts:4-5` (`CASHOUT_MARGIN = 0.2`, `MIN_CASHOUT_SCORES = 500`), `:14-16`; `src/app/(dashboard)/merchant-wallet/page.tsx:309` ("100 Scores = £0.80 · Minimum 500 Scores · 3 business days").
- **Current behaviour.** The merchant wallet states the net figure at the point of cash-out but does not say that 20 percent is retained; the public Scores pages do not mention it.
- **Intended behaviour.** `scores-engine.test.ts` "pays clubs 80% of face value on cash-out".
- **Presentation or transaction.** Transaction with a disclosure gap.
- **Potential financial impact.** SHIFTUP retains 20 percent of face value on every cash-out; face value itself depends on item 1.
- **Existing tests.** `scores-engine.test.ts` (80 percent), at the 100 rate.
- **Recommended correction.** State the retained share next to the cash-out amount once item 1 is settled.
- **Owner approval required.** Yes.

## 6. Joining bonus wording

- **Files.** `src/lib/actions/waiting-list.ts:88-93` (`p_joining_bonus: 500`, fallback `?? 500`), `supabase/migrations/20261024000048_waiting_list.sql:77` (`p_joining_bonus INTEGER DEFAULT 500`), copy `src/app/waitlist/[clubId]/page.tsx:150` ("500 Scores joining bonus"), `src/components/waiting-list/JoinForm.tsx:66,80`, `src/components/waiting-list/WaitlistAdminTable.tsx:24`, `src/app/(dashboard)/waitlist-status/page.tsx:134`.
- **Current behaviour.** 500 is written in three places and in the copy. JoinForm says "You'll earn Scores just for waiting", which no code reviewed here awards (not verified end to end).
- **Presentation or transaction.** Both: the bonus credits a wallet.
- **Potential financial impact.** 500 Scores is £1.00 at 500 per £1 and £5.00 at 100 per £1 (item 1); the wallet shows the 100 rate.
- **Existing tests.** None found for the waiting-list bonus.
- **Recommended correction.** Single constant; confirm the "earn Scores just for waiting" claim or remove it.
- **Owner approval required.** Yes (wording and amount).

## 7. Stripe versus Square wording

- **Files and findings.**
  - Square (player and coach flows): `src/app/api/checkout/route.ts:2`, `src/app/api/player/plan/route.ts:2`, `src/app/api/square/webhook/route.ts`, `src/components/plan/PlanOptions.tsx:34,44` ("Pay with Square"), `src/components/auth/AuthShell.tsx:76`, FAQ `src/components/v6/pages-logic.ts:21,81`, `src/components/site/FaqAccordion.tsx:18`, `src/components/site/PricingView.tsx:90`.
  - Stripe (club flows): `src/lib/stripe/*`, `src/components/club/StripeConnectCard.tsx`, `SubscriptionCard.tsx`, `ScoresPacksPanel.tsx`, `/api/club/scores-packs`. The 04B document records a 5 percent platform fee in `src/lib/stripe/client.ts` for coaching (`APPLICATION_FEE_PCT = 0.05`) while coach checkout is Square (`src/app/api/checkout/route.ts`); both exist in the repository and which is live for coaching was not verified.
- **Current behaviour.** Player plans and coaching checkout say Square UK; club subscriptions, Connect and Scores packs say Stripe. The FAQ line "Paid plans are month on month through Square UK" sits beside a club tab that includes annual plans billed through Stripe.
- **Presentation or transaction.** Presentation. Which processor handles coach payments in production is a transaction question that this read-only review cannot settle.
- **Potential financial impact.** Not financial; compliance and trust.
- **Existing tests.** `payments-fulfil.test.ts`, `payments-subscription.test.ts` (Square flow).
- **Recommended correction.** Word each flow with its own processor; confirm which one is live for coaching.
- **Owner approval required.** Yes.

## 8. Annual subscription wording

- **Files.** `src/components/club/SubscriptionCard.tsx:107` ("Annual (save 2mo)"), `src/lib/types/subscription.ts:117` ("save 2 months").
- **Current behaviour.** Arithmetic is consistent for all three paid tiers: annual price equals ten monthly payments (Pro £29.99 monthly, £299.90 annual; next tier £59.99 and £599.90; top tier £99.99 and £999.90). The label abbreviates "months" to "mo" and the saving is stated for every tier, but the code comment records it only on one tier.
- **Presentation or transaction.** Presentation. Prices are real Stripe charges.
- **Potential financial impact.** None identified.
- **Existing tests.** `payments-subscription.test.ts` (not confirmed to cover the label).
- **Recommended correction.** Optionally "Annual (two months free)"; no price change.
- **Owner approval required.** Yes for any wording change (commercial copy). Left unchanged in Phase 10.

## 9. Junior Wellness eligibility

- **Files.** Copy: `src/components/v6/pages-logic.ts:40` ("Wellness and soreness tracking are never shown on junior accounts"). Navigation hides Wellness for juniors on both platforms: `src/lib/nav/hubs.ts:42,83`, `expo/lib/hubs.ts:18,59`, `expo/lib/roleTabs.ts:29,60` (`hideForJunior: true`). Route and API: `src/app/(dashboard)/wellness/page.tsx` (calls `requireUser()` only), `src/app/api/wellness/readiness/route.ts` (calls `refuseIfLocked` only, no age test).
- **Current behaviour.** The tab is hidden for an under-18, but no age check was found on the `/wellness` pages or the readiness API reviewed here. The coach-facing function checks adulthood (`wellness.full.test.ts:98`, `is_junior`). `refuseIfLocked` applies only where `UNDER_18_LOCK_ENABLED` is on, and production flag state is unverified.
- **Presentation or transaction.** Policy and safeguarding; no money.
- **Existing tests.** `src/__tests__/hubs.test.ts:11-13` and `expo.hubs-parity.test.ts` (navigation only); `wellness.full.test.ts` (coach function).
- **Recommended correction.** Owner and safeguarding lead to confirm the rule, then decide whether the route and API must enforce it. Not changed.
- **Owner approval required.** Yes (safeguarding).

## 10. Hard-coded 500 in the club Scores pool

- **File.** `src/components/club/ScoresPacksPanel.tsx:59`: `£{(poolBalance / 500).toFixed(2)}` ("Face value").
- **Current behaviour.** Uses a local literal 500, consistent with item 1's 500 rate, while the wallet shows 100.
- **Presentation or transaction.** Presentation.
- **Recommended correction.** Use the item 1 constant once decided. Left unchanged.
- **Owner approval required.** With item 1.

---

## Owner decisions list (in order)

1. The Scores rate (items 1, 2, 3, 5, 6, 10): one authoritative rate, and whether any existing balance or cash-out needs review.
2. Whether Scores packs are consistent with the public "never sold" statement (item 4).
3. Junior Wellness enforcement (item 9).
4. Processor wording by flow (item 7) and any wording changes to items 5, 6 and 8.

## Limits

Repository read only. No production database, Stripe, Square or Tango account was queried. Production feature-flag state remains unverified, so statements about what is live are conditional.

## Phase 11C corrections of fact

Recorded 2026-12-28. Detail in `docs/design-v7-clean/phase-11/commercial/COMMERCIAL_CORRECTION_PLAN.md`.

- SQL Scores Pay and cash-out already run at 500 Scores = £1 (migration `20261111000001`), while TypeScript and UI display use 100 since commit `3b9ca459`. Preview and payout disagree if that migration is applied (production state unverified).
- Charity and fee-offset 100-rate fallbacks are display or form-prefill only; the RPCs refuse transactions without a settings row.
- `WalletSummary.tsx` has no importer; it is not a live 100-rate consumer.
- Rewards V1 gift tiers (about 100 Scores = £1) conflict with the 500 Scores = £1 standard and fail safely when face value is missing.
- Queued cash-outs store no GBP amount, so historical value is not recoverable from the database.

---

## RC1-B status update (owner decisions recorded; local implementation, not deployed)

| # | Status | Notes |
|---|---|---|
| 1 Two Scores rates | Implemented locally, tests pass; **migration not applied, production state unverified** | Standard 100 Scores = £1. `pricing.ts` now single-sourced. v6 homepage copy and `companion.ts` still say 500 (protected; owner decision). |
| 2 Gift-card fallback | Implemented and unit-tested | Explicit face value only; rejects before debit. Legacy route validated by shared validator, no route-level test. |
| 4 Packs vs "never sold" copy | Wording corrected (non-v6 copy). v6 copy not touched. | Pack economics concern open: £1.50 per 500 Scores vs £5 face. Owner decision. |
| 5 Cash-out margin disclosure | Implemented locally (Review and Confirm, gross/margin/net) | Not exercised in a browser. |
| 10 Hard-coded 500 pool face value | Implemented (`SCORES_PER_GBP`) | |
| New: queued cash-outs | **Open, owner review required** | No per-request record before `scores_cashout_requests`; rate at submission cannot be established from the repository. |
| New: charity and fee-offset | Retained by decision, discrepancy documented | SQL default 500 vs TypeScript fallback 100. |

Details: `docs/design-v7-clean/rc1/commercial/`.

---

## RC2-A status update (29 December 2026)

Statuses use the RC2 classification. "Implemented and verified" means unit tests plus a throwaway local Postgres; nothing was applied to or read from any real database, Stripe account or provider. Details in `docs/design-v7-clean/rc2/commercial/`.

| # | Issue | RC2 status | Notes |
| --- | --- | --- | --- |
| 1 | Two Scores rates | **Implemented and verified** (RC1, extended RC2) | Standard 100 = GBP 1 across TypeScript and (local) SQL; production database not yet migrated: **Requires owner action** to apply and to decide queued cash-outs |
| 2 | Gift-card fallback | **Implemented and verified** | RC1 removed the fallback on the Tremendous and legacy Tango routes; RC2 found and fixed the scratch-card gift prize path (`src/lib/scratch/service.ts`) which had no face-value validation; route-level tests added |
| 3 | Charity and fee-offset fallbacks | **Implemented and verified** (defaults) / **Requires owner action** (existing rows) | Fallback and column defaults now 100; existing rows untouched because the database cannot tell inherited from explicit; owner reconciliation list prepared |
| 4 | Scores packs sold to clubs against public copy | **Requires owner action** | Pack price decided (GBP 5 per 500). `scores_pool_balance` has no consumer in the repository; public wording and the product promise need an owner decision |
| 5 | Cash-out margin disclosure | **Implemented and verified** (RC1) | Gross, margin and net disclosed; 20% retained; queued requests unvalued, owner review |
| 6 | Joining bonus 500 hard-coded | Deferred enhancement | Not in RC2-A scope |
| 7 | Square versus Stripe wording | Deferred enhancement | Not in RC2-A scope |
| 8 | "Annual (save 2mo)" | Deferred enhancement | Not in RC2-A scope |
| 9 | Junior Wellness enforcement | See RC2-B documents | Not in RC2-A scope |
| 10 | Hard-coded 500 in club pool face value | **Implemented and verified** (RC1) | Uses `SCORES_PER_GBP` |
| new | Pack price GBP 5 per 500, server authoritative | **Implemented and verified** locally | Not deployed; Stripe unchanged (inline price data) |
| new | Pack webhook accepted any paid amount | **Implemented and verified** | Mismatches are not credited and go to `review` |
| new | Pack pool Scores have no award path | **Requires owner action** (product gap; a blocker only if self-checkout is switched on) | Pool is credited but never debited; keep self-checkout off until decided |
