# Visual placement inventory and hero collision audit (public website)

Measured on the release candidate dev build, Chromium (Google Chrome, reduced motion on). WebKit and Safari were NOT available in this workspace and have NOT been tested.

## Hero collision audit
- Script: `scripts/visual-audit/hero-audit.cjs <baseUrl> <comma-separated paths> [screenshotDir]`.
- Method: heading line boxes (Range client rects, not just the element box) are tested for real rectangle intersection against every visible image, figure, canvas, svg, button, link and paragraph in the same hero band. Images are measured by their visible clipping box. Overlaps under 12% of the heading font size (line-height slack against the eyebrow) are ignored. Page-level horizontal overflow and media clipped by the viewport edge are also flagged.
- Reproduced defect before the fix: Players hero at 1024 to 1920 px, heading overlapping the replay image by up to 243 px, media pinned to the bottom-right with empty space above it.
- After the fix: 17 public pages x 8 widths (320, 390, 430, 768, 1024, 1280, 1440, 1920) = 136 combinations, 0 collisions, 0 overflow, 0 clipped media.
- Screenshots were also inspected by eye at 390, 768, 1024, 1440 and 1920 for Players and at 1440 for the other role and pillar heroes.

## Changes made
- Role heroes: headline capped (`clamp(44px, 24px + 5.6vw, 112px)`), balanced 5fr/6fr grid from 1024 px, media centred in its own column.
- Players hero: replay screenshot replaced by a three-panel product composition built from the existing captures (pose analysis, technique mark with priority fix, Academy plan). Lime emphasis on "training" kept. CTAs unchanged.
- Coaches "The tools you coach with": four distinct visuals in one frame, synced to the active tool (tabs pattern with arrow, Home and End keys, 280 ms fade, none under reduced motion). Students (roster and review status), 3D Reviews (pose capture plus a cue), Sessions and Pricing (week and two price sheets, no invented prices), Messages and Community (parent-included thread, coaches channel). All labelled example data.
- Analysis hero: replay screenshot replaced by the pitch map and wagon wheel capture.
- Grassroots section: the two photographs removed.

## Placement inventory (rendered DOM, 1440 px)
Re-run with `scripts/visual-audit/placement-inventory.cjs`. Before this change `replay-3d-adult-player` was the primary visual on the Players hero, the Coaches tools section and the Analysis hero. Now it is used only inside the Players week journey and the home product section, where the 3D replay is the subject.

Remaining honest gaps: the product capture library has 20 screens and no coach messages, coach sessions or coach roster captures, so those are compact coded compositions. No approved cricket footage frames exist in the repo, so no footage-derived hero was possible; Parents and Community heroes still use the existing licensed photographs. Parents hero crop (helmet close-up) is unchanged and should be reviewed by the owner.

## Second pass: Parents, Academy, Wellness, Community heroes
- Parents: helmet photograph removed. Product-led composition: junior consent record, registered children with consent counts, and the three default parent controls (existing copy). Headline back to size L.
- Academy: headline no longer forced onto three lines; single readable panel from Academy home (Continue, Cricket IQ, levels). The duplicate of that capture lower on the page was replaced by a lesson-header crop. Captures of lessons and locked states contain placeholder wording, so they are not used in heroes.
- Wellness: check-in plus readiness trend side by side (preparation and readiness). No recovery capture exists, so recovery is not depicted in the hero.
- Community: existing club photograph kept (participation, shared cricket) with the feed capture beneath it.
- All four render through `<HeroVisual id="..." />`; to replace one with owner footage or real analysis frames, set its entry in `src/components/public/hero-visuals.ts` (no page change needed). Covered by `src/__tests__/public.hero-visuals.test.ts`.
- Re-audit: 17 pages x 8 widths, 0 collisions, overflow or clipped media. Chromium only; no WebKit here.
