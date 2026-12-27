# Scores rate: implementation proposal (NOT executed)

Status: proposal for owner and commercial decision. Nothing here has been implemented. No constants, balances, gift-card prices, cash-out, checkout, database defaults, payment integrations or earning rules were changed in Phase 1.2. Evidence base: `SCORES_CONVERSION_AUDIT.md`.

Proposed platform benchmark (per the owner): **500 Scores = £1**, subject to checking existing production commitments.

## 1. What each rate means

| Item | 100 Scores = £1 (current TS benchmark) | 500 Scores = £1 (proposed) |
|---|---|---|
| 1,250 Scores (demo balance) | £12.50 | £2.50 |
| 1 Score | 1p | 0.2p |
| Gift card £5 (currently 500 Scores) | par | would be 2,500 Scores at par, or stay at 500 and become a 5x discount |
| Gift card £10 / £25 (950 / 2,200) | 95 / 88 per £ | 4,750 / 11,000 at par |
| Cash-out (SQL: 0.0016 per Score, 80% of face) | 500 Scores = £0.80 today, which is 625 Scores per £1 cash | 500 Scores = £0.80 (already consistent with 500 per £) |
| Scores Pay at checkout (SQL and `payments/pricing.ts`) | 500 per £ today | already consistent |

So the proposal aligns the *display and Rewards TypeScript layer* (wallet, Play panel, rules panel, Expo wallet card, merchant wallet label, nav helper, FeeSettingsForm default) with the checkout, cash-out SQL and fee-offset default that already use 500. Rewards V1 gift-card face values are the main thing that would need a decision, because they were authored at 100 per £.

## 2. Financial implications to quantify before deciding

1. **Outstanding liability.** Total unredeemed Scores multiplied by each rate. At 100 per £ the liability is 5x larger than at 500 per £. Needs a read-only production query (sum of wallet balances, by role) that I did not run.
2. **Gift cards already issued or in flight** under Rewards V1 (500/950/2200 tiers): count and value, and whether any were promised publicly.
3. **Earning rate vs redemption rate.** Earn amounts (for example +50 per clip) are configurable in the admin Scores rules. At 100 per £ a clip is worth 50p, at 500 per £ it is 10p. Marketing, club fee-offset and charity expectations differ accordingly.
4. **Club fee offsets and charity.** `scores_per_pound` is per club in the database (default 500 after `20261111000001`). Existing club rows may hold 1000 or other values from earlier defaults; each needs checking.
5. **Cash-out margin.** The 20% margin (`CASHOUT_MARGIN`) is applied identically; confirm it is the intended commercial term.
6. **Accounting treatment** of Scores as a liability or marketing cost, for the finance owner.

## 3. Options

- **A. Standardise on 500 per £ (proposed).** Change TS constants and every UI label; re-price gift cards (decision: keep face-value par at higher Score costs, or keep Score costs and accept a 5x subsidy). Balances left nominally unchanged. Users see their GBP-equivalent fall 5x in any "Worth £x" display, which needs a communication plan.
- **B. Rescale balances x5 with the move to 500.** Keeps displayed value constant if the earlier display was promised. Requires a ledger migration, an audit trail and a change to earning amounts or the stated earn tables.
- **C. Standardise on 100 per £.** Would require changing checkout, cash-out SQL, fee-offset defaults and charity defaults, which are the larger and money-moving paths. Highest risk.
- **D. Two named units.** Keep both but rename (for example Scores and Credits) so they stop being the same unit. Larger product change.

## 4. Migration outline for option A (not to be run)

1. Read-only audit queries on production: balances by role, gift-card redemptions, `club_fee_settings.scores_per_pound`, `charity_settings.scores_per_pound`, last 90 days of redemption and cash-out volume.
2. Owner decision on gift-card pricing and on whether to rescale balances.
3. Single reviewed change: `SCORES_PER_GBP` to 500 in `src/lib/types/scores.ts`; update merchant wallet text (which currently implies 100 per £0.80), `FeeSettingsForm` default, `PlayPanel`, `WalletSummary`, `ScoresRulesPanel`, `redeem-gift-card` fallback, `Navbar` helper, Expo `WalletCard`, `lib/ai/companion.ts` system prompt, `OrderBreakdown`, waitlist copy; reprice or annotate gift-card catalogue migration; no edit to historical migrations.
4. Data migration only if option B is chosen, in a new migration, with a before/after ledger reconciliation and a dry run on a copy.
5. Feature-flag or staged release, with a rollback that restores constants and, for B, reverses the ledger entries.

## 5. Regression testing required

- Update `scores-engine.test.ts` (asserts 100) and add a single cross-layer test that fails if TS, SQL defaults and checkout constants disagree.
- `payments-pricing.test.ts`, fee-offset and charity tests, gift-card redemption tests, merchant cash-out tests, wallet display snapshots, Expo wallet tests.
- SQL-level tests for `scores_per_pound`, cash-out rate and Scores Pay on a test database (never production).
- Manual UAT with seeded accounts across Player, Coach and Parent wallets.

## 6. Open questions for the owner

Which gift-card pricing is intended? Were any public or contractual statements made at 100 per £ or at 500 per £? Do existing balances represent promised value? Who signs off the finance treatment?
