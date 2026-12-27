# Scores audit (`/scores`)

Screenshots: `scores-1440/390`. Source: `src/app/scores/page.tsx` -> `ScoresV6`; `scores.template.tsx` (159 lines); view model `scoresVals` in `pages-logic.ts`; launch rules `src/lib/scores/launch.ts`. Legacy: `src/app/features/scores/page.tsx` (redirected). Complexity: medium to high until the commercial decision is made. Nothing about rates, balances, earning rules, gift cards, redemption or payments was changed.

**Exact copy.** Heading "Turn every session into real savings." / "Players, Coaches and Parents earn Scores through everyday cricket activity, and you can stack them with verified 20% Club savings and promo codes at Square UK checkout." "How you earn." "Amounts shown are examples and can change. Your current earning amounts are shown in the app." Players: Film and upload a clip +50; Finish Academy lessons and Net Lab drills +40; Join Net Challenges +100; weekly streak +75; Invite teammates +250. "Plan multipliers: What an active month earns." Free 1x 1,380; Pro 2x; Elite 3x; Legend 4x. "How redemption works." "Two clear views." "Applied instantly." Four-step order. CTA "Every session counts. Start earning free."

## Public wording that depends on the unresolved commercial decision

1. Every earning amount (+50, +40, +100, +75, +250, and the coach and parent lists).
2. The monthly example (1,380 base Scores) and plan multipliers 1x to 4x.
3. "Real savings", "Scores on subscriptions, clip reviews or coaching sessions".
4. The conversion of 500 Scores = £1 (shown on `/our-story`, "Worth £2.50" on the Players demo, `f = n / 500` in `pages-logic.ts`).
5. "One shared wallet across every role", "separate Scores and Redemptions tabs".
6. The footers on Pricing and every role page repeating "Players, Coaches and Parents can all earn and redeem Scores".
7. FAQ "Pricing, Club 20% and Scores" group; gift cards are not named on this page.

## Findings

| # | Priority | Finding |
|---|---|---|
| 1 | P0 | Public earning amounts do not match the launch rules in `launch.ts`: check-in 5, lesson 10, drill 15, clip 20, improvement 40, sign-off 25, feed post 5, referral 50, streak 25 (each at most once a day; no weekly cap). The page says +50 clip, +40 lesson, +250 friend. The disclaimer says "examples", which is weak when the difference is two to five times. |
| 2 | P0 | Launch Scores is off until `LAUNCH_SCORES_ENABLED=true` and a migration is applied (comment in `launch.ts`). The page cannot be assumed to describe live behaviour. |
| 3 | P0 | Multipliers 1x to 4x by plan were not found in code (see PRICING_AUDIT). |
| 4 | P1 | The headline promises "real savings" before showing what a Score is worth; conversion appears only in the order list and on `/our-story`. |
| 5 | P1 | "Coaches earn +100 per review on time", "+150 per DBS renewal", "Parents +200 per junior link" are reward structures not found in `launch.ts`. Rewarding DBS renewal and linking juniors also needs a safeguarding view. |
| 6 | P1 | "Illustrative" labels appear in small grey type; the monthly example sits next to a four-column plan comparison that reads as a promise. |
| 7 | P2 | Repetition: "Scores" appears in nearly every sentence. "Net Lab drills" is a product term not used elsewhere. |
| 8 | P2 | Scratch cards and rules exist (`/scratch-card-rules`) but are not linked from this page. |

**Accessibility.** Role tabs use roving tabindex. **Responsive.** Plan multiplier cards stack at 390 with no overflow.

**Recommendation.** After the commercial decision, rewrite from `launch.ts` values only, one conversion statement, no plan multiplier unless implemented, and link the scratch card rules.
