# Pricing audit (`/pricing`, `/pricing?tab=clubs`)

Screenshots: `pricing-1440/390`, `pricing-clubs-1440/390`. Source: `src/app/pricing/page.tsx`, `PagesV6.tsx` (`PricingV6`), `pricing.template.tsx` (199 lines), `site-content.ts` `PR` (line ~141) and `pricingFor`. Complexity: medium. No commercial terms were changed.

**Purpose.** Show Individuals (Players, Coaches, Parents tabs) and Clubs. Heading "Start at £0." / "Free to start. Paid month on month, cancel anytime. Paid upgrades are taken securely on the web through Square." Clubs tab: "Shiftup Club Plans, Coming soon, From £29.99/mo", "Register club interest".

## Trace of every advertised price

| Advertised | Implementation | Result |
|---|---|---|
| Player Pro £9.99, Elite £14.99, Legend £19.99 | `lib/payments/plans.ts` (999, 1499, 1999); `lib/billing/player-plans.ts` | Match |
| Coach Pro £9.99, Coach Academy £14.99 | `plans.ts` (999, 1499) | Match |
| Parent Pass £2.99 | `plans.ts` (299) | Match. The Parents page benefit tiles say £4.99 (conflict) |
| Club plan from £29.99/mo | `TIER_CONFIG.starter.monthlyPence = 2999`; `annualPence` £299.90 | Match; clubs "coming soon" and set up by agreement on `/contact` |
| 20% club saving | `CLUB_MEMBER_DISCOUNT_PERCENT = 20` | Match |
| Order: base, minus 20%, minus promo, minus Scores, never below £0 | `pricing.ts` comment and `priceCheckout`; 500 Scores = £1 | Match |
| 5% marketplace fee, £10 minimum | `pricing.ts` | Match (FAQ) |
| Square checkout | `payments/checkout.ts` uses `lib/square/client` | Match |

## Entitlements not found in code (confirm with engineering)

Pro "Unlimited clip uploads", "8 Coach AI sessions a month", "2x Scores earning"; Elite "20 Coach AI sessions", "Detailed technical report on each clip", "3 months progress history and match notes", "3x"; Legend "Unlimited Coach AI sessions", "Frame-by-frame analysis" (a frame-by-frame view exists in `AnalyseClient.tsx`, plan gating not traced), "4x", "Early access to new features". Coach: "Up to 5 / 25 linked players", "Unlimited linked players and multi-squad management", "Advanced coaching analytics", "Shareable player and parent development reports". Parent: "Up to 3 juniors".

## Issue register

| # | Priority | Issue |
|---|---|---|
| 1 | P0 | Parent Pass £4.99 on `/roles/parents` vs £2.99 here and in code. |
| 2 | P0 | Entitlement claims above are unverified; two Scores multipliers and Coach AI session caps are marketed as plan differences. |
| 3 | P1 | Two billing stacks: web checkout uses Square (`payments/*`); `billing/player-plans.ts` builds Stripe lookup keys and `lib/stripe/*` serves club plans and Scores packs. Copy says only Square. Confirm which is live for each product. |
| 4 | P1 | "Club members save 20% once their club joins a SHIFTUP Club plan (coming soon)" invites a saving that cannot yet be had; the Clubs tab sells "Verified 20% member savings". Clear wording needed on availability. |
| 5 | P1 | `TIER_CONFIG` shows a club add-on of £2.99 for members (`memberAnalysisAddOnPence = 299`) that no public page mentions. |
| 6 | P1 | Foot note "Players, Coaches and Parents can all earn and redeem Scores" depends on the unresolved Scores decision. |
| 7 | P2 | Chips "RECOMMENDED", "FLAGSHIP", "MOST POPULAR" (no usage data supports "most popular"), "ONE FLAT FEE". |
| 8 | P2 | "Free forever" with "Get your first fix." is slightly coy; the free plan has one fix, not a trial. |
| 9 | P2 | Mobile: four plan cards stack to a very long page; no comparison row. |

**Accessibility.** Tabs have roving tabindex (Phase 1). Plan cards are lists; chips are text. Colour: gold "flagship" cards use dark text on cream (pass).
