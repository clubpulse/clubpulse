# SHIFTUP V7 Phase 07: Academy, Wellness and Community

Presentation only. Not merged, not deployed. Phase 08 not started.

## 1. Implementation commits
- Implementation: `a096ffff` (components, scoped stylesheet, preview screens).
- Evidence and report: the commit that follows it.

## 2. Screenshot archives
`phase-07/before/` and `phase-07/after/`: Academy home (started, nothing started, junior), Academy lesson theory card, Academy completion, locked and coming-soon states, Wellness overview (checked in and empty), Community feed (populated, empty, junior) and the Community unavailable state, each at 320, 390, 768, 1024, 1440 and 1920 (66 captures per set). `report.json` in each folder records overflow and console errors: no overflow and no console errors in either set. "Before" was rendered from a worktree of `8790cee1` with the same fixture file and the same extracted `AcademyHomeView`, so both sets use identical synthetic values.

## 3. Recordings
`phase-07/recordings/before-*` and `after-*`: Academy home load (reveal and progress ring), Wellness check-in taps, Community feed load and Replies toggle (1280 x 800). In the preview the Replies list stays on "Loading replies" because the server action has no database; that is a preview limit.

## 4. Visual changelogs
**Academy** (navy, Ivory editorial, teal accent, Carbon and Forest supporting): Forest hero panel holding the existing group line and Continue button; Today's Cricket IQ card on an Ivory editorial surface; three level cards in a row from 900 px, each with a progress ring showing the existing passed count and a segmented bar of passed against total lessons; Barlow Condensed titles with a teal rule; Inter tracked small-caps eyebrows; 10 px radii and hairline borders; staggered 320 ms reveal and 420 ms segment growth, off under reduced motion. Existing ring and tick animations kept.
**Wellness** (navy, pink accent, Graphite and Carbon): Barlow page title with pink rule; check-in scores as large numerals on Graphite keys with pink selected state; saved check-in shown as four numeral tiles (Sleep, Mood, Soreness, Stress, out of 5) above the existing tip; readiness trend on a Carbon panel with weekly date ticks in British short dates, larger axis labels, rounded lines, and four legend tiles with the existing four-week averages in Barlow numerals and "average out of 5"; steps count in larger numerals with "of 10,000" and a pink bar.
**Community** (navy, Forest, Ivory, blue accent): underline scope tabs in place of pills; Forest composer surface; hairline-separated editorial posts with Forest avatars and a blue applauded state; Ivory "Your feed" rail card with blue rule; shared card style given a blue rule and tighter radius for the other Community pages; staggered post reveal, off under reduced motion.

## 5. Feature and measurement preservation
No change to lesson completion, progress calculations, level unlocking, Cricket IQ selection, entitlements or Scores; check-in validation, saving and tip selection; trend series, averages, data window (28 days) and trend sentence; feed scopes, posting, applauding, replying, reporting, blocking, holds and moderation; messaging; junior access and consent; health integrations and steps bridge. All strings used by source-reading tests were kept (`"A1"`, `"A0"`, Today's Cricket IQ, Applaud, `wellness-page`, `wellness-overview`, `feed-layout`). `AcademyHome.tsx` was split into the data wrapper and a pure `AcademyHomeView` with identical markup so the preview could render it.

## 6. Test results
tsc, eslint (src), lint:emoji (1904 files) and lint:stack (2129 files) clean. Nav clearance at 390 (junior audience), scrolled to the bottom: last actionable element sits 39 to 310 px above the fixed navigation on every screen. Full Jest (both workstreams): 250 suites passed, 2768 tests passed, 2 skipped.

## 7. Outstanding limitations
- Rendering checked in desktop Chromium only, with injected fonts. Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim.
- Authenticated, database-backed screens are not renderable in the preview: Academy home itself (rendered through the pure view), level and track pages, lesson practical and film screens, Wellness routine, skills, recovery, fitness and support pages, Community messages, notifications, discovery, coach discovery and nearby opportunities. They inherit the changed card, eyebrow, title, button and ring primitives but were not captured individually.
- The steps strip renders only inside the phone app (it reads the native bridge), so it was not captured.
- Community post images are not part of the existing component; no imagery was added. Authentic cricket imagery for Community and Academy lesson media remains a requirement: licensed adult net-practice and match-day photography, licensed instructional footage (Carbon video surfaces), no identifiable juniors without written parental consent. Existing "Illustration to come" lesson placeholders are unchanged.
- Existing Academy lesson placeholder wording in the preview is layout filler, not content.

## 8. Functional concerns (not changed)
- The Academy home first line reads "U14 to U17" style labels from existing rules; nothing changed.
- Wellness "average" values are shown with a one-decimal rounding from the existing function; the trend sentence thresholds are untouched.
- The Cricket IQ pillar badge colours are hard-coded for dark surfaces; they are overridden by scoped CSS on the Ivory card.

## 9. Asset register lines (for the parent to merge)
No asset added. Fonts: Barlow Condensed and Inter via existing `next/font`. Ivory, Forest, Carbon and Graphite are colour tokens only.
