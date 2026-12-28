# Phase 11C: Commercial correction plan

Status: PROPOSAL ONLY. Nothing in this document has been implemented. No constant, balance, price, fee, entitlement or flag was changed. Every item needs explicit owner approval before any code or database change.

Policy reference (owner, subject to approval): standard 500 Scores = £1.

## 1. Headline finding

The repository holds three economies at once, so a single constant swap would be wrong and would break at least one live path.

| Layer | Rate | Where |
| --- | --- | --- |
| SQL payment functions | 500 Scores = £1 | `20261111000001_scores_rate.sql`: `process_scores_payment` (0.2p per Score), `request_scores_cashout` (0.0016 per Score, 20% margin); `scores_per_pound` defaults of 500 in `club_fee_settings` and `charity_settings` |
| TypeScript constant and UI | 100 Scores = £1 | `src/lib/types/scores.ts` `SCORES_PER_GBP = 100`, set by Rewards V1 commit `3b9ca459` (2026-12-27); previously 500 |
| Second TS constant | 500 Scores = £1 | `src/lib/payments/pricing.ts` `SCORES_PER_POUND = 500` (checkout) |
| Rewards V1 gift tiers | about 100 Scores = £1, with bulk discount | `src/lib/rewards/v1.ts`: 500 = £5, 950 = £10, 2,200 = £25 |

Consequence if migration `20261111000001` is applied in production (not verified): the wallet and Scores Pay screens tell a player 100 Scores = £0.80 on cash-out, while the database pays 500 Scores = £0.80. That is a five-fold disclosure error on a payout.

Corrections of fact to the Phase 10 register are recorded in section 13.

## 2. Per-path analysis

For each path: files, current calculation, intended calculation (policy), existing tests, illustrative impact, historical implications, database change, proposed correction, owner approval.

### 2.1 Wallet conversion display
- Files: `src/lib/types/scores.ts` (constant and `scoresToPence`, `cashoutPence`), `src/lib/utils/format.ts:19` (re-export), `expo/components/WalletCard.tsx`, `src/components/play/PlayPanel.tsx:70`. `WalletSummary.tsx` has no importer (dead code).
- Current: `floor(scores * 100 / 100)` pence, so 1 Score = 1p.
- Intended: 500 Scores = £1, so 1 Score = 0.2p.
- Tests: `scores-engine.test.ts` pins 100 (`scoresToPence(100) = 100`, `cashoutPence(500) = 400`).
- Impact (illustrative): a 1,000 Score balance displays as £10.00; at policy it is £2.00.
- Historical: none. Display only; balances are stored in Scores.
- DB: none.
- Correction: after the owner chooses the rate per path (section 3), change the constant in one reviewed commit, update the pinned test, and update every display consumer listed in 2.2 to 2.7 in the same commit.
- Approval: required. Blocks 2.2, 2.3, 2.6.

### 2.2 Scores Pay (player to merchant)
- Files: SQL `process_scores_payment` (0.2p per Score, 5% fee); `src/app/(dashboard)/scores-pay/page.tsx:16,113`.
- Current: SQL stores `gbp_pence` per payment at the 500 rate. The page computes `equivalent` at 100. A 500 Score payment is shown as £5.00 and recorded as £1.00.
- Intended: 500 = £1 (SQL already conforms).
- Tests: none on the SQL rate beyond migration content; `scores-engine.test.ts` covers the TS side at 100.
- Historical: `scores_payments.gbp_pence` is immutable per row; fee and net are stored in Scores. Nothing to restate if the SQL has always been at 500 since 2026-11-11; if the earlier 1p migration was ever live, rows before that date carry 1p rates (not verified).
- DB: none, provided production has `20261111000001`. Verification of production migration state is outstanding.
- Correction: display only. Page uses the corrected constant.
- Approval: required for the display change; no financial effect.

### 2.3 Merchant wallet and cash-out
- Files: `src/app/(dashboard)/merchant-wallet/page.tsx` (13, 153, 169, 207, 250 "100 Scores = £0.80", 275), `src/app/api/scores/cashout/route.ts:52` (`available_gbp_pence: cashoutPence(...)`), SQL `request_scores_cashout`.
- Current: UI previews payout at 100 Scores = £0.80. SQL moves Scores to `pending_cashout` and returns pence at 500 Scores = £0.80. The confirmation message uses the SQL value, so preview and confirmation disagree.
- Intended: retain the 20% margin and disclose clearly: 500 Scores = £1 gross, £0.80 paid.
- Impact: a merchant with 5,000 Scores sees £40.00 available and is confirmed £8.00.
- Historical: `request_scores_cashout` writes no GBP amount to any ledger row. The GBP value of queued cash-outs cannot be recovered from the database. Any cash-out already queued must be reconciled by hand against the SQL response (provider log or admin queue) before any payout run.
- DB: recommend adding a `gbp_pence` column to the cash-out queue row so future cash-outs record the quoted amount. New migration, owner approval and production application are separate steps.
- Correction: route and page use one shared helper at the agreed rate; add the stored amount.
- Approval: required. Highest financial risk after 2.4.

### 2.4 Gift-card redemption
- Files: `src/lib/rewards/v1.ts`, `src/lib/rewards/redeem.ts`, `src/app/api/rewards/redeem-gift-card/route.ts` (live path); legacy `src/app/api/scores/redeem-gift-card/route.ts:108` (`reward.tango_amount_gbp ?? reward.creds_cost / SCORES_PER_GBP`) called from `src/app/(dashboard)/gift-cards/page.tsx:83`.
- Current: live V1 tiers are 500 Scores for £5, 950 for £10, 2,200 for £25 (about 100/£1, discounts of 5% and 12% on the larger tiers). `redeemGiftCard` requires catalogue `gift_value_gbp` and fails safely with 404 "Gift card not found." when missing, and refunds on provider failure.
- Conflict with policy: at 500 Scores = £1 a £5 card costs 2,500 Scores. The V1 tiers are five times cheaper than the standard. This is an owner decision, not a bug I can resolve.
- Legacy path: the `/ SCORES_PER_GBP` fallback only fires when `tango_amount_gbp` is null. All seeded legacy rows have it. The fallback would price at 100/£1 if a row lacked it. The policy requires failing safely instead.
- Tests: `rewards.v1.test.ts` pins the tiers. No test for the legacy fallback.
- Impact: choosing 500/£1 for gift cards makes a £5 card 2,500 Scores; choosing to keep the V1 tiers means the standard does not apply to gift cards and the policy should say so.
- Historical: `reward_redemptions.creds_spent` stores Scores at time of redemption; unaffected.
- DB: if tiers change, a new catalogue migration (never edit an applied migration). Migration `20261227000002` is "written, not applied" per its commit message; its production state is unverified. If it has not been applied, tier changes cost nothing historically.
- Correction (two options): A) keep V1 tiers and document them as the gift-card exception; B) reprice tiers to 500/£1. Either way, remove the legacy fallback so a missing face value fails safely, and retire or redirect `/gift-cards` to the V1 route.
- Approval: required. Decision on A or B comes first.

### 2.5 Charity donations
- Files: SQL `donate_to_charity` (`20261024000021_charity.sql`), `src/lib/actions/charity.ts:48`, `charity/page.tsx:27`, `admin/club/charity/actions.ts:34`, `admin/club/charity/page.tsx:19,31`, `CharityCard.tsx:19,21`.
- Current: the RPC refuses donations without a `charity_settings` row, so TS fallbacks (1000 and 100) are display only. It stores `scores_donated` and `pence_value` per donation (immutable). `CharityCard` derives total raised from `total_scores_donated / current scores_per_pound`, so editing a club's rate retroactively changes the displayed total. `total_donated_pence` is never updated by the function.
- Intended: default 500, subject to club settings.
- Impact: a club that donated 10,000 Scores at 500 shows £20.00; if an admin saves 100 the same donations display as £100.00. Real money pledged would be misreported.
- Historical: use the stored `pence_value` sum for totals, not the current rate.
- DB: none for the fix; optional migration to keep `total_donated_pence` in step.
- Correction: display total from stored pence; make fallbacks read 500 via one constant; do not change donation maths.
- Approval: required for the display basis; no balance change.

### 2.6 Club fee offsets
- Files: SQL `apply_fee_offset` (`20261024000016_fee_offsets.sql`), `src/components/fee-offset/FeeSettingsForm.tsx:18`, `admin/club/fee-offset/page.tsx`.
- Current: SQL requires a settings row; default 500. The admin form prefills `SCORES_PER_GBP` (100) when no row exists, so an admin who saves unchanged sets 100, which makes offsets five times more generous (a £100 fee absorbs 10,000 Scores instead of 50,000).
- Intended: default 500.
- Historical: `fee_offset_applications` stores `scores_applied` and `pence_offset` at time of application.
- Gating: `/fee-offset` is a payment href behind `clubPaymentsEnabled()`.
- Correction: prefill 500 from a named default (`DEFAULT_FEE_OFFSET_SCORES_PER_POUND = 500`), without touching the global constant.
- Approval: required.

### 2.7 Club cash-out
Same function as 2.3. Margin of 20% retained as policy. Disclosure copy proposal: "500 Scores = £1. A 20% handling margin applies, so 500 Scores pays £0.80." Needs owner approval of wording.

### 2.8 Club Scores packs
- Files: `src/lib/stripe/scores-packs.ts`, `src/lib/types/subscription.ts:46-50` (unreferenced `SCORES_PACK_MARKUP`, `SCORES_PER_PACK_UNIT`), `ScoresPacksPanel.tsx:59` (hard-codes `/ 500`), admin route `/admin/club/scores-packs` (exists, linked from the admin club page), SQL `credit_scores_pack`.
- Current: packs seeded at £1.50 per 500 Scores (2,500 = £7.50 to 50,000 = £150). Buying a pack credits `clubs.scores_pool_balance`. Compare: 500 Scores is £1 face value, so a club pays 50% over face value.
- Intended: distinguish club-funded packs (club pays, distributes to members) from direct player purchases. The code has no direct player purchase; do not add one under this plan.
- Historical: `scores_pack_purchases` stores `scores_amount` and `price_pence` per row.
- Correction: wording only, plus a named constant replacing the literal 500. The 50% markup needs an explicit owner statement because the copy never discloses it.
- Approval: required for disclosure wording.
- Note: `ScoresPacksPanel` and `SubscriptionCard` have no non-dev-preview importer, so the pack route may be rendered by a different component; confirm before editing.

### 2.9 Joining bonus
- Files: `src/lib/actions/waiting-list.ts:88-93` (`p_joining_bonus: 500`, fallback 500), SQL `approve_waiting_list_entry` (default 500), `JoinForm.tsx`.
- Current: 500 Scores credited on approval; stored in `waiting_list.joining_bonus_awarded`. Copy says "You'll earn Scores just for waiting". No code was found that awards Scores for waiting.
- Intended: retain 500.
- Correction: none to the value. Copy: remove or qualify "earn Scores just for waiting" unless an award path exists. Owner decision on which.
- Approval: required for the copy change (it is a commercial promise).

### 2.10 Subscription wording
- Files: `src/lib/types/subscription.ts:117,135,154` (annual 29,990 / 59,990 / 99,990 pence against monthly 2,999 / 5,999 / 9,999); `SubscriptionCard.tsx:107` "Annual (save 2mo)".
- Fact: annual equals ten months, so the saving is two months, about 16.7%. The label is accurate. `SubscriptionCard` has no production importer, so it is not rendered today.
- Correction: none required. Recommend "Annual (two months free)" if the card is ever rendered. Player plan wording in `PlanOptions.tsx` and `pricing.template.tsx` was not changed.
- Approval: not needed unless wording is edited.

### 2.11 Payment-provider wording
- Square UK: player plans and coach bookings (`api/checkout/route.ts`, `PlanOptions.tsx`, `PricingView.tsx:90`, `BookCoach.tsx:36`, `AuthShell.tsx:76`, `SignUpForm.tsx:30`, `checkout/start/page.tsx:10`, `v6/pricing.template.tsx:22,189`, `v6/pages-logic.ts:21,81`, `SupportPages.tsx:34,84,149`).
- Stripe: club subscriptions, Connect and Scores packs (`src/lib/stripe/*`).
- Inaccurate: `src/app/refunds/page.tsx:25` says "Payments are taken by Square" globally, but club subscriptions and packs are taken by Stripe. Dead components `FaqAccordion.tsx:18` and `ScoresView.tsx:53` carry the same claim and are not rendered.
- Correction: refunds page states provider per product. `v6/*` files are protected for animation reasons; copy in `pricing.template.tsx` and `pages-logic.ts` needs a separate owner decision, as those files sit under the protected tree.
- Approval: required (customer-facing legal wording).

## 3. Decisions needed from the owner

1. Is 500 Scores = £1 the rate for gift cards, or do the V1 tiers (about 100/£1) stand as the explicit exception?
2. Confirm the production migration state of `20261111000001_scores_rate.sql` and `20261227000002_rewards_v1_earning_redeeming.sql` (read-only check, cannot be done from here).
3. Approve disclosure wording for the 20% cash-out margin and the 50% pack markup.
4. Decide the joining-bonus "earn Scores for waiting" promise.
5. Approve the order below.

## 4. Proposed implementation order (each its own commit and PR)

1. Verify production migration state (read-only).
2. Single rate helper plus pinned tests, with display consumers (2.1, 2.2, 2.3 preview).
3. Cash-out amount recording (2.3 DB change) before any payout run.
4. Gift-card path (2.4) per decision 1.
5. Charity and fee-offset defaults (2.5, 2.6).
6. Packs and joining bonus copy (2.8, 2.9).
7. Provider wording (2.11).

## 5. Test plan

- Replace the single 100-rate expectation with per-path tests: Scores Pay, cash-out preview equals cash-out confirmation, charity total from stored pence, fee-offset prefill, legacy gift-card fallback fails safely.
- A cross-layer test that parses the SQL rate literals and asserts they equal the TS helper, so the two cannot drift again (the earlier comment claiming parity is what drifted).
- Do not weaken `scores-engine.test.ts`; change the constant and expectations in one explicit commit.

## 6. Rollback

All code changes are revertible with `git revert`. Database changes are additive (new column, new migration) and are not rolled back by reverting code; hold them behind a separate approved release step. No balance rewriting is proposed anywhere in this plan.
