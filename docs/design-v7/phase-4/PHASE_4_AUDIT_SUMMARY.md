# Phase 4 audit summary: authenticated player application

Branch `design/shiftup-v7-phase-4-audit`, based on Phase 3 (`4daa1d20`). Audit only: no application code, flags, prices, prompts, models, entitlements or Expo files were changed. Nothing merged or deployed.

## How this was done, and its limit

Source audit of 138 page routes, the app shell, navigation definitions, Home, Analysis, Academy, Wellness, Community, Coach AI, coach bookings, profile, Scores and the design system. **No authenticated page was rendered** (no fixture or seeded account in the repository, no local Supabase, and gates must not be bypassed). So there are **no authenticated screenshots**, none were fabricated, and every "verified" item means read in source. See ACCESSIBILITY_AUDIT for the path to close this.

## The picture in five lines

1. Home does not yet answer "what next?": the next-session link points at a parked page, counts are capped or fail open, and clip links skip the individual result.
2. Analysis is the strongest part and already honest (confidence caps, hidden score when unclear, single-camera disclaimer), but the labels around it (arm straightness, speed km/h, mark /100) promise more than the maths supports.
3. 3D replay, ball tracking and coach reviews exist in the app, while the public site no longer claims 3D. The owner needs to decide the claim and the "Clip or 3D review" product name.
4. Academy has 20 written lessons of 60, and analysis links to about four of them; the AI practice plan exists but is requested, not automatic.
5. Wellness (junior content versus hidden nav), Community (closed at launch), Coach AI (no AI label, paid gate discovered late) and Scores (rate conflict) each need an owner decision before redesign.

## Decisions requested from the owner

1. Is the fixtures feature part of launch Schedule? (P4-01, P4-06)
2. Restore a verified 3D claim publicly, and what to call the product? (P4-07)
3. Speed: show as an estimate band or remove from progress charts? (P4-10)
4. Rename "Bowling arm straightness" and keep a no-legality-ruling stance? (P4-09)
5. Junior access to Wellness and to the AI coach; adult wellness opt-in and visibility. (P4-14, P4-49, P4-63)
6. Paid-entitlement policy for Coach AI and the coaching read (Commercial Readiness Register); one server-side default-off switch for all plan kinds. (P4-19, P4-58)
7. Scores rate: 100 or 500 per pound. (P4-74)
8. Fund an authenticated test fixture so the next phase can be reviewed in a browser. (Accessibility)

## Suggested order for Phase 5 (implementation, after sign-off)

1. Home: fix links, counts, error states, individual result links, bookings on Schedule. (S-M)
2. Analysis labels and pre-record guidance; progress window labels. (S)
3. Shared tokens and a small component set before restyling pages. (L, enabling)
4. Navigation single source of truth with Expo parity. (M)
5. Coach AI interface (label, state, live region). (S)
6. Settings hub. (M-L)

## Files in this audit

PLAYER_ROUTE_INVENTORY, APPLICATION_SHELL_AUDIT, PLAYER_HOME_AUDIT, ANALYSIS_WORKFLOW_AUDIT, ANALYSIS_RESULTS_AUDIT, DEVELOPMENT_AND_PROGRESS_AUDIT, ACADEMY_AUDIT, SCHEDULE_AUDIT, WELLNESS_AUDIT, COMMUNITY_AUDIT, COACH_AI_AUDIT, COACH_DISCOVERY_AND_BOOKINGS_AUDIT, PROFILE_AND_SETTINGS_AUDIT, SCORES_AND_WALLET_AUDIT, APPLICATION_DESIGN_SYSTEM_AUDIT, EDITORIAL_AUDIT, ACCESSIBILITY_AUDIT, PRODUCT_CLAIMS_REGISTER, ISSUE_REGISTER, PHASE_4_AUDIT_SUMMARY.

## CI

Phase 3 implementation commit `cf0f0a66`: all five checks passed (Vercel Preview Comments, netlab, secrets, web, audit). Closure commit `4daa1d20`: four checks passed and `web` was still running when last read.

Not verified on a physical phone, in Firefox, in WebKit, or with a screen reader.
