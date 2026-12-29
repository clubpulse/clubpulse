# SHIFTUP V8.0 release candidate: status (29 December 2026)

Branch: `release/shiftup-v8-0-rc` (from `preview/shiftup-v8-product-redesign`, with `preview/shiftup-v7-2-public-refinement` merged in, clean, no conflicts). Not merged to main. Nothing deployed, migrated or published.

## Contents
Public website (V7.1 and V7.2), web application redesign so far (V8: Player Home, Net Lab review, analysis results view, 3D replay guard and camera), RC1/RC2 commercial, safeguarding and accessibility work already on the V8 lineage, product visual contract.

## What is NOT yet in a releasable state (honest list)
- V8 redesign is incomplete: Coach, Parent, Club Admin, Academy, Wellness, Community, Scores, Cricket CV and native screens have not been redesigned. Analysis results view is not wired into the live client (only a result-card reorder is). Net Lab review component is not confirmed in the real flow. The connected player journey does not exist.
- Public product captures are the older V7.1 captures and do not match the final V8 interface.
- Native: not built, not device-tested.
- Browser: Chromium (local) only. No Safari, Firefox, physical device or screen-reader test.
- Authenticated role-based testing: not done in this environment (no non-production Supabase with seeded roles was used).
- GVHMR/SMPL-X reconstruction: no cricket run yet; stays disabled in production.

## Verified on this branch so far
See `VERIFICATION_LOG.md` (filled in as runs complete).
