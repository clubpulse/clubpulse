# Shared product visual asset contract (V7.2 and V8)

Status: framework only. No new master visuals have been produced yet. This records the agreed rules so neither workstream overwrites the other.

## Ownership
- V8 (`preview/shiftup-v8-product-redesign`) owns the authenticated interface and the presentational fixture components (`/dev-preview/<id>`, 404 in production). Master visuals are captured from those components only.
- V7.2 owns public placement: `src/components/public/` and `public/site/product/`. V7.2 consumes masters; it does not design product screens.
- Neither branch edits the other's files. Integration happens after owner approval of both, not before.

## Master sizes (targets; keep the source proportions)
Product landscape 1920x1200; cinematic 1920x1080; mobile 1080x1920; technical detail 1600x1200; square 1200x1200. One canonical master per feature; a responsive variant only where the layout genuinely needs one.

## The 20 features
Video Analysis, Technical Focus, Net Lab, Pitch Map, Wagon Wheel, Ball Tracking, Realistic 3D Replay, Technique Comparison, Player Home, Progress, Academy, Cricket IQ, Wellness, Community, Coach Workspace, Parent Workspace, Club Management, Scores, Cricket CV, Scheduling and coaching bookings.

Current state in V8 fixtures: Net Lab review, Analysis result, Player Home and the player-today-pending screens exist. The others are not yet redesigned, so their public captures are the older V7.1 ones and are OUT OF DATE relative to the V8 direction.

## Rules
- Real product components, fixture data labelled as demonstration data, no invented capabilities, no unrelated footage implied to have produced a result.
- Capture method: Playwright against the V8 dev-preview route at fixed viewport, fonts and state, written to a per-asset manifest entry (source route, commit, viewport, date, data label). The existing `public/site/product/manifest.json` is the starting format.
- No GPS or EXIF, no ZIPs or originals in the repo, no real club names, no public-figure photos.
- Keep concise example-data and technical-limit labels; drop screenshot borders, redundant device frames and extra captions.
- Animated demonstrations: reuse the same components, ship a static poster, honour reduced motion, lazy-load. Homepage opening animation stays untouched.

## Placement inventory (current code)
Captures are consumed through `phone()`/`desktop()`/`Shot`/`ProductFrame` in `home/sections.tsx`, `pages/roles/PlayersPage.tsx`, `pages/pillars/shared.tsx` and `media.tsx`. The Players page uses academy-home, community-feed, replay-3d and wellness-overview. Capture files in `public/site/product/` cover about 34 screens across adult-player, junior, parent, coach and admin audiences. A per-page placement table has not been compiled yet.

## Not done
Master library, per-asset provenance for new masters, responsive variants, animated demonstrations, before/after comparison, recordings.
