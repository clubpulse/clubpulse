# Phase 3 product claims register

Status: V verified in source; P partly; U unverified or not found by code search; C contradiction. "Not found" means a search of `src` found no matching implementation, not that none exists.

| ID | Page | Claim | Status | Evidence or note |
|---|---|---|---|---|
| W1 | Wellness pillar | "Your personal wellness check-ins remain private to you." | P | Adults can opt in to share weekly averages with club coaches (`get_consented_readiness`, `wellness_share_consent`); notes never; under-18s never. Owner to approve wording |
| W2 | Wellness pillar | Junior responses not shared via parent progress view | V | `parent/progress/page.tsx` |
| W3 | Players | Opt in to share weekly averages with senior club coaches | V | same function; minimum two check-ins, adults only |
| W4 | Coaches | "Opted-in check-in shows soreness"; "Check squad workload before selection" | P | averages only |
| P1 | Parents | Parent Pass £4.99 | C | £2.99 in pricing and `plans.ts` (299) |
| P2 | Pricing | Prices and 20% club saving, 5% fee, £10 minimum, 500 Scores = £1 | V | `plans.ts`, `pricing.ts` |
| P3 | Pricing | Coach AI sessions 8/20/unlimited; Scores multipliers 2x/3x/4x; unlimited clips; history 3 months | U | not found |
| P4 | Pricing | Coach 5/25/unlimited players; Parent 3 juniors; analytics, reports | U | not found |
| P5 | Pricing | "Frame-by-frame analysis" (Legend) | P | view exists in `AnalyseClient.tsx`; plan gating not traced |
| P6 | Pricing/FAQ | Square UK checkout, "plan unlocks instantly" | P | `payments/checkout.ts`; Stripe also present for clubs and packs |
| S1 | Scores | +50 clip, +40 lesson, +100 challenge, +75 week, +250 friend | C | `launch.ts`: 20, 10 (drill 15), n/a, 25 (streak), 50 (referral) |
| S2 | Scores | Plan multipliers 1x to 4x, 1,380 example | U | no multiplier found; labelled illustrative |
| S3 | Scores | Coach and parent earning lists | U | not in `launch.ts` |
| S4 | Scores | Live earning | P | `LAUNCH_SCORES_ENABLED` flag off until migration applied |
| A1 | Players | Coach AI "Live now" | U | `COACH_CHAT_ENABLED` not read |
| A2 | Players | Release 118.4 km/h, line 0.12 m | U | rough estimate only (`ball-track.ts`) |
| A3 | Coaches/FAQ | 3D replay and 3D review | U | behind `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED` |
| A4 | FAQ | "one priority fix" | P | fix-it returns one lesson and one drill per point |
| C1 | Safeguarding/Parents | Community adults only; under-18s kept out | P | env-driven (`communityOpen`, `juniorsOpen`, `UNDER_18_LOCK_ENABLED`) |
| C2 | FAQ | "Parents decide community access" | C | contradicts C1 |
| C3 | Safeguarding/FAQ | No direct adult-to-child messaging | P | parent-approved contact path exists; `COMMUNITY_JUNIOR_DMS` flag |
| D1 | Safeguarding/Coaches | DBS check before bookings | V | `coachAccess` in coach sessions route |
| D2 | FAQ | "every coach is DBS verified" | P | gate is on bookings only |
| D3 | Coaches | "Club-verified DBS check required to work with under-18s" | U | club verification flow not traced |
| R1 | Safeguarding | Reports go to club safeguarding officer and SHIFTUP Admin | U | `safeguarding_incidents` insert; recipients not traced |
| M1 | Coaches | Messages "Spinner: Direct" | U | unclear if adult |
| M2 | Parents | Match stats, calendar, communication oversight | U | parent progress shows technique marks and clips |
| O1 | Footer | "Values shown on this site are illustrative." | P | conflicts with real prices |

Phase 2 pillar wording stays as shipped except W1, which the owner should confirm.

## Phase 3 resolution

| ID | Resolution |
|---|---|
| W1 | Public wording now "Your individual wellness check-ins and personal notes remain private." Adult-share sentence held: `get_consented_readiness` exists in SQL but no app or web code opts adults in or calls it. |
| W3, W4 | Not published as live; coaches page states averages sharing is not yet available in the app |
| P1 | Parent Pass £2.99 |
| P3, P4 | Removed from all public copy |
| Coach AI, 3D, 118.4 km/h, "Live now" | Removed |
| Community future access | Removed |
| Founder pull quote | Removed pending confirmation |
| "Respond within 2 working days", "In development" status | Removed |
| Coach messaging | Not claimed; delivery notes (`api/balls/[ballId]/notes`) shown instead, production presence unverified |
