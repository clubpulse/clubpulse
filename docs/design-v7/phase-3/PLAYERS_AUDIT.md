# Players audit (`/roles/players`)

Screenshots: `screenshots/players-1440.jpg`, `players-390.jpg`. Source: `src/components/v6/site-content.ts` (`P.players`, line ~97; screens `S.pHome`, `S.pAnalysis`, `S.pAcademy`, `S.pWellness`, `S.pCoach`), `subpage.template.tsx`, `SubpageV6.tsx`. Complexity to redesign: medium (copy and demo data are in one file; the 732-line template is `@ts-nocheck`).

**Purpose and audience.** Explain SHIFTUP to an individual adult or senior player and convert to a free account. Primary action: "Start for free". Secondary: compare plans.

**Headings and exact copy (1440).** "Your daily training companion." / "One clip becomes one clear fix and a short drill plan. Check in, train and earn Scores. Free to start." Band "A week with SHIFTUP: One clip. One plan." (Monday Film, Wednesday Drill, Friday Check in, Saturday Play). "In the app: Five screens. One plan." (Home, Analysis, Academy, Wellness, Coach AI). "What you get: Built around you." (Analysis, Academy, Wellness, Community and Scores, Find a coach). Pricing "Start at £0." CTA "Start training with a plan."

**Visual structure.** Hero with phone; weekly band; tabbed phone demo with five screens; benefits grid; embedded four-plan pricing; CTA. Same skeleton as Coaches and Parents (SubpageV6), differing in copy and accent only.

**Journey.** Learn the loop (film, drill, check in, play) then plan then sign up. The journey is coherent for a player who films. It does not show scheduling, and Community is a benefit tile with no screen.

## Findings

| # | Priority | Finding | Source |
|---|---|---|---|
| 1 | P0 | "Coach AI: Live now" and status "Live". Coach AI availability depends on `COACH_CHAT_ENABLED` (hidden environment value, not read). Cannot be asserted publicly until verified. | `S.pCoach` in `site-content.ts` |
| 2 | P0 | Analysis demo shows "Release 118.4 km/h", "Line 0.12 m". Labelled "Illustrative" but specific; speed is a rough estimate in `ball-track.ts`. Phase 2 removed such figures from the pillar page. | `S.pAnalysis` |
| 3 | P0 | Pricing tiers claim "8 / 20 / unlimited Coach AI sessions", "2x / 3x / 4x Scores earning", "Unlimited clip uploads", "3 months progress history". No matching entitlement or multiplier was found in `src` by code search. Needs engineering confirmation. See PRICING_AUDIT. | `PR.players` |
| 4 | P1 | Home screen shows "1,250 Scores, worth £2.50" (500 Scores = £1 in `pricing.ts`). Depends on the unresolved Scores decision. | `S.pHome` |
| 5 | P1 | Wellness tile reads "Opt in to share weekly averages with senior club coaches". This matches `get_consented_readiness` (adults only, no notes, minimum two check-ins). Keep; but the Wellness pillar says check-ins "remain private to you". See SAFEGUARDING_AUDIT and PRODUCT_CLAIMS_REGISTER W1. | benefits, `wellness_full.sql` |
| 6 | P1 | Wellness demo draws five-step bars, while the app has three taps (Sleep, Mood, Soreness). Text was corrected in Phase 2 closure; the visual still shows bars. | `S.pWellness` blocks `Bars` |
| 7 | P1 | The Phase 2 pillars (Analysis, Academy, Wellness) are described here again in near-identical one-liners; the page repeats the pillar pages rather than telling a player journey. | benefits |
| 8 | P1 | Scheduling and training progress are missing: no session calendar, no progress view, although `/academy/progress` exists. | page structure |
| 9 | P2 | Generic phrasing: "Built around you.", "Calm, clear", "daily training companion", "Play and earn". Cricket terms are thin: "Net Lab" is mentioned only in Scores copy. | headings |
| 10 | P2 | Hero says "earn Scores" before the player has seen what Scores are; the Scores decision is open. | lede |
| 11 | P2 | Demo uses a fictional "Front arm" fix: acceptable, but the Analysis pillar now avoids implying a single fix per clip. Check consistency. | demos |

**Accessibility.** One `main`, one `h1`. Phone-demo tabs use roving tabindex and keyboard keys (Phase 1). The phone mock duplicates text that is also in the visible description; confirm `aria-hidden` on the mock (not verified). **Responsive.** No overflow at 390. **Animation.** Hero line reveal, phone tab swap; reduced motion shows final state.

**Recommendations.** Rebuild as a journey: first film, review, practise, compare, check in, with scheduling only if it exists. Replace speed figures with a generic annotated frame. Remove "Live now" until Coach AI is verified. State plan entitlements only after engineering confirms them.
