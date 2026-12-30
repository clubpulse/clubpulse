# RC2-A: Scores provenance and sustainability

Based on the code and migrations in the repository only. **No production data was read.** Where a figure would be needed, a read-only query is given and the figure is left blank. Nothing here adds a redemption restriction.

## Lifecycle by category

| Category | Where it enters | Where it is held | What the ledger records | Can it reach a cashable merchant wallet? |
|---|---|---|---|---|
| Earned (engine rules, quiz, check-in, etc.) | `award_scores()` | `creds_wallet.reward_balance` | `scores_ledger` row with the rule key as `source` | No path found: Scores Pay debits `flexi_balance` only |
| Earned (steps, volunteer approval, sport, Awin shopping, legacy awards) | `increment_creds_balance()` | `creds_wallet.flexi_balance` | A trigger records any rise of `lifetime_earned` as `source = 'other'` (no origin detail) | **Yes**: flexi Scores can be paid to a club by Scores Pay |
| Promotional (scratch card prizes, milestones, joining bonus) | Same two functions as above depending on the code path | `flexi_balance` or `reward_balance` | Engine awards keep their rule key; others are `other` | As above |
| Club-funded pack Scores | `credit_scores_pack()` after a Stripe payment | `clubs.scores_pool_balance` (a club counter) | `scores_pack_purchases` row (money, Scores, status) | **No path found.** Nothing debits the pool or moves pool Scores to players or merchant wallets |
| Merchant receipts | `process_scores_payment()` | `merchant_wallets.scores_balance` (net of the 5% fee) | `scores_payments` row per payment (payer, club, Scores, pence, fee, net) | They are the cashable balance |
| Transfers between players | None found | n/a | n/a | n/a |
| Redemptions (gift card, offers) | `redeem_reward*` RPCs | Debit wallet | `reward_redemptions` | n/a (spend) |
| Charity, fee offset | `donate_to_charity`, `apply_fee_offset` | Debit `flexi_balance` | Their own tables with stored pence value | n/a (spend) |
| Cash-out | `request_scores_cashout()` | `merchant_wallets.pending_cashout` (aggregate) | New `scores_cashout_requests` row (RC1); none before | n/a |

## Is provenance retained?
- **Earnings:** partly. Engine awards are tagged by rule; everything that goes through `increment_creds_balance` is lumped as `other`. The wallet holds two balances, not per-origin pots.
- **Spending:** the ledger is credit-only (`CHECK (amount > 0)`), so debits are visible only in each spend table.
- **Purchased pack Scores:** held in the club pool with full purchase provenance, but they never enter a player wallet in this repository.
- **Merchant wallet:** aggregate. It cannot say how much of a club's balance came from which player's earned versus promotional Scores.

## Can purchased Scores reach a cashable wallet?
Not by any code path in the repository. Pack Scores stop at `clubs.scores_pool_balance`. If a future feature awards pool Scores to members, those Scores would become ordinary player Scores and could be paid to a club (a different club or the same one) and cashed out at 80%. At the approved GBP 5 per 500 the club has paid face value, so cashing out returns 80% of what was paid: no profit. Recording provenance would be needed to prove that, and **no restriction is added** here.

## Awin earning rate (observation, not changed)
`commissionToScores` awards 50 Scores per GBP 1 of commission, split 80/20 athlete/club. At the standard 1p per Score that is 50p of face value per GBP 1 of commission before the split, so it is below commission, not above. It is an earning rate and out of scope for the standard conversion.

## Sustainability exposure (formulas; fill from read-only queries)
Run by the owner in a read-only session; none of these was run:
1. Player liability at face value: `SELECT sum(flexi_balance + reward_balance) FROM creds_wallet;` x GBP 0.01. Only `flexi_balance` can reach a club by Scores Pay; the cashable fraction at 80% is `sum(flexi_balance) x 0.008` pounds.
2. Club wallets: `SELECT sum(scores_balance), sum(pending_cashout), sum(lifetime_received) FROM merchant_wallets;` Net cash-out exposure of balances = `sum(scores_balance) x 0.008`.
3. Pack revenue: `SELECT sum(price_pence), sum(scores_amount) FROM scores_pack_purchases WHERE payment_status='succeeded';` Pool Scores outstanding: `SELECT sum(scores_pool_balance) FROM clubs;`
4. Scores Pay valuation history (shows when 0.2p to 1p moved): query 4 in the RC1 reconciliation document.
5. Gift-card redemptions by tier: `SELECT r.slug, count(*), sum(rr.creds_spent) FROM reward_redemptions rr JOIN rewards_catalogue r ON r.id=rr.reward_id GROUP BY 1;`

## Scenario labels (illustrative only, not production figures)
- Scenario A: a club buys one 5,000-Score pack (GBP 50). If those 5,000 Scores reached a cashable wallet and were cashed out the club would receive GBP 40; platform keeps GBP 10 of the 20% margin; in that loop the platform is GBP 10 up before Stripe fees. If the Scores are instead spent as rewards, the platform holds GBP 50 of revenue against reward costs that are not recorded in the repository.
- Scenario B (previous price, for contrast): pack GBP 15, same cash-out GBP 40, a GBP 25 loss per pack in the loop case. This is the exposure the new price removes.

## Owner decisions or checks
- Confirm the intended consumer of `scores_pool_balance` (see pack report).
- Decide whether to add origin tags to the wallet or ledger before any pool-to-player feature is built. Not done; no schema change proposed for RC2.
