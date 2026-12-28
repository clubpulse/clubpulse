# Scores and wallet audit

Audit only. Sources: `app/(dashboard)/launch-scores/page.tsx`, `components/home/LaunchScoresView.tsx`, `lib/scores/launch-screen.ts`, `/marketplace`, `/gift-cards`, `/play`, scratch cards, `lib/billing`, `lib/payments/checkout.ts`.

## Structure

There is no `/wallet` route (`/wallet` is only in the proxy protected list). The wallet is the top of **`/launch-scores`**: the large balance with "Spendable Scores in your wallet", then Weekly, Best week, Season, "Swap Scores for rewards, gift cards, merch and kit discounts." with a link to `/marketplace`, a kit-deals link only when `/kit-discounts` is not parked ("Spend Scores on cricket kit deals"), and "What earns Scores".

## Findings

| ID | Sev | Finding |
|---|---|---|
| P4-74 | P1 | Scores to pounds rate conflict (100 vs 500 per pound across `lib` and `docs`; see `docs/design-v7/SCORES_CONVERSION_AUDIT.md`). The checkout uses 500 per pound; the Coach AI prompt says 500. Resolve before any player-facing rate is shown. |
| P4-75 | P1 | Paid scratch cards are held pending a Gambling Act review; do not show them or their odds in V7 pages. |
| P4-76 | P2 | `LaunchScoresView` has no `h1` in its own file. |
| P4-77 | P2 | Weekly, Best week and Season definitions (calendar vs rolling) are not stated on the page. |
| P4-78 | P2 | Scores cannot be spent by juniors on coach bookings (`canUseScores={!lock.junior}`); the reason is not explained. |
| P4-79 | P2 | Gift card tiers (500 for 5, 950 for 10, 2200 for 25) imply different rates per tier; show the saving or the rate plainly. |
