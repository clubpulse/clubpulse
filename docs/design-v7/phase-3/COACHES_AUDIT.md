# Coaches audit (`/roles/coaches`)

Screenshots: `screenshots/coaches-1440.jpg`, `coaches-390.jpg`. Source: `site-content.ts` `P.coaches` (line ~105). Complexity: medium.

**Purpose and audience.** Persuade a club or independent coach to join; free plan then paid. Primary action "Start for free".

**Headings and exact copy.** "Coach the fix, not the spreadsheet." / "Review shared clips fast, send one clear cue, assign short drills and keep squad workloads sensible." Band "Less admin. More coaching." (Monday Clips arrive, Tuesday One cue, Wednesday Assign, Friday Readiness). "Four screens for the squad." (Students, 3D Reviews, Sessions and Pricing, Messages and Community). "Coaching, simplified." Pricing "Coaches start at £0." CTA "Bring SHIFTUP to your nets."

**Workflow compared with the product.** Verified in source: coach sessions are blocked until the coach's DBS check is valid (`src/app/api/coach/sessions/route.ts`, `coachAccess`); the 5% fee and the £10 minimum price (`payments/pricing.ts`: `MARKETPLACE_FEE_PERCENT = 5`, `COACH_MIN_PRICE_PENCE = 1000`, default fee mode `coach_100`); a coach sees a player's analyses only while a confirmed coaching booking exists (`lib/analysis/progress.ts`); consented readiness averages for adults only (`get_consented_readiness`).

## Findings

| # | Priority | Finding | Source |
|---|---|---|---|
| 1 | P0 | "Spinner: Opted-in check-in shows soreness" and "Readiness: Check squad workload before selection". Readiness is visible only as averages, adults only, with consent, minimum two check-ins, no notes, and never under-18s. The copy reads as individual, day-level soreness for any squad member. | `S.screens[0]`, step "Friday" |
| 2 | P0 | "3D Reviews: Open a shared clip in 2D or 3D, check the ball path". 3D is behind `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED` (open PR). Ball path is a rough estimate. | `S.screens[1]` |
| 3 | P0 | Messages demo lists "Spinner: See you Saturday at 10" tagged "Direct" beside "Junior threads: Via parent". The page does not say the spinner is an adult. A direct coach thread with a possible junior contradicts the "no direct adult-to-child messaging" claim. | `S.screens[3]` |
| 4 | P1 | Plan limits "Up to 5 / 25 linked players", "Unlimited AI video breakdowns", "multi-squad management", "Advanced coaching analytics", "Shareable player and parent development reports" were not found in code by search. | `PR.coaches` |
| 5 | P1 | "Club-verified DBS safeguarding gate" (Coach Free) and "A club-verified DBS check is required to work with under-18s" vs the Safeguarding page "A coach needs a valid DBS check on record before they can take a booking". Two different scopes (work with under-18s vs take a booking). Code verifies the booking gate only. | benefits, `SafeguardingV6` |
| 6 | P1 | Qualifications are not claimed to be verified (good). "Qualifications log" is accurate wording; do not upgrade to "qualified" or "accredited". | benefits |
| 7 | P1 | Booking and qualification requirements are in a benefit tile only; no screen shows the booking flow, a drill assignment, squad management or coach progress views, although the audit brief lists them. | page structure |
| 8 | P1 | Demo prices ("Analysis from £15 · 1-to-1 from £40/hr", "SHIFTUP fixed price £18") are illustrative but sit near the real £10 minimum rule. | `S.screens[2]` |
| 9 | P2 | Generic phrasing: "Coaching, simplified.", "Less admin. More coaching.", "Coach the fix, not the spreadsheet." (the last is distinctive). Cricket terms good: "nets", "seam bowler", "keeper". | headings |
| 10 | P2 | The hero photograph shows a coach with a young bowler. Confirm consent and licence (`/site/media/coaches-hero.jpg`). | hero |

**Accessibility, responsive, animation.** As Players. No overflow at 390.

**Recommendations.** Build the page around the real workflow (clips arrive when shared or after a booking, review, cue, drill, progress), and state limits only once confirmed. Replace readiness wording with "adult players can choose to share weekly averages". Remove 3D and ball path until verified. Label every demo person as adult or remove the direct thread.
