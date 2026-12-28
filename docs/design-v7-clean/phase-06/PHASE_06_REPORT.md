# SHIFTUP V7 Phase 06: Performance workspace and cricket visualisations

Branch `design/shiftup-v7-clean`, from `f17ea4a1`. Presentation only. Not merged, not deployed. Phase 07 not started.

## 1. Implementation commit
Implementation commit `0538f800`; evidence and report in the following commit.

## 2. Phase 05 visual closure summary
- Tokens aligned to the approved system: Carbon #101211, Ivory #F5F4EF, Forest #10251E, Graphite #252925. Navy surfaces are named as such (`--pa-navy` #0A1024, `--pa-navy-panel` #111936, `--pa-navy-raised` #1A2240). No global stylesheet rewrite; all rules stay under `.pa*` scopes.
- Fixed mobile navigation: at 390 wide, scrolled to the bottom, the last actionable element ends 63 to 181 px above the navigation top on Today, Progress, Schedule and Home (navigation top 707; last action 644, 643, 526, 644). Full-page screenshots show the navigation overlapping only because of capture mode.
- Desktop: Home content width 1280 at 1200 px and above (scoped by `:has(.pa)`); Progress and Schedule use two columns. No module was invented.
- No-footage fallback: compact 52 px forest strip, single column on desktop.
- Equivalent fixtures: the before set is rendered from a baseline worktree with the old markup and the same invented figures as the after set.
- Streak: `StreakCard` is not rendered anywhere in the production app (only in the dev preview Performance screen and an older preview Progress fixture). Production Home and Progress never showed it, so nothing was lost; the older preview fixture was not equivalent. Recorded as a functional note, not changed.
- All other existing Home and Progress content, calculations and destinations are unchanged (Jest source-reading tests pass).

## 3. Before and after screenshots
`phase-06/before/` and `phase-06/after/` (analysis entry, pose figure and comparison, ball tracking, canvas pitch map, Net Lab, Net Lab diagrams, 3D replay, 3D empty, performance, junior analysis entry), each at 320, 390, 768, 1024, 1440 and 1920. `p05-before/` and `p05-after/` hold the Phase 05 closure set. `report.json` beside each set records overflow and console errors.

## 4. Technical animation recordings
`phase-06/recordings/before-*` and `after-*`: 3D replay play, pitch-map trajectory, Net Lab diagrams, identical inputs, 1280 x 800, software WebGL.

## 5. Technical visualisation design specification
- Surfaces: Carbon media stages, navy app panels, Graphite control bars, existing Amber analysis accent on result cards. Radius 10.
- Pitch map (Net Lab): mown grass stripes, clay strip, popping, bowling and return creases, stumps and bails, Batter and Bowler labels, length bands labelled Yorker, Full, Good, Short, marker numbers only (full name kept in the accessible label), legend.
- Wagon wheel: striped overhead ground, 30-yard style inner ring (dashed), boundary rope, pitch, Straight, Off side and Leg side labels (side follows the existing `wagonEnd` convention), legend, "Simulated / projected" note.
- Ball-tracking canvas pitch map: same grass and clay palette, end labels, legend (bounce point, ball path, swing), note that swing is in video pixels, not metres.
- Comparison panel: Carbon panel, tabular numerals, value labels on trend bars, caption stating the bar scale.
- 3D replay: ACES tone mapping, finer grass, procedural clay pitch, calmer sky, muted stands, thinner boundary rope, 38 degree camera, mobile pixel ratio cap 1.5 and 1024 shadow map. Caption states the view is estimated from video, not motion capture.
- Analysis workspace: Carbon media stage, Graphite frame-control bar, amber-topped result cards, footage left and technical panels right from 1200 px (footage sticky), single stacked column below that.

## 6. Visual rendering changelog
`AnalyseClient.tsx` (class hooks, stage and control colours, new `workspace.css`), `NetLabDiagrams.tsx`, `components/analysis/PitchMap.tsx`, `ComparisonPanel.tsx`, `PoseFigure.tsx`, `CricketGround3D.tsx`, `ReplayViewer.tsx` (skeleton), `player-app.css`, `PlayerProgress.tsx`, `PlayerSchedule.tsx`.

## 7. Measurement and feature preservation
`git diff` shows no change under `src/lib`, `src/app/api`, `src/components/v6` or the homepage. Coordinate mappings (`PITCH` rect, `pitchPoint`, `wagonEnd`, canvas crease and trajectory mapping), replay timing, OrbitControls, pose and joint data, comparison logic and all labels' underlying values are unchanged. No score, percentage, benchmark or trend was added. Existing disclaimers kept; the 3D caption was made more explicit. Jest: 250 suites passed, 2768 tests passed, 2 skipped (same as Phase 05). tsc, eslint, lint:emoji (1896 files) and lint:stack clean.

## 8 and 9. Media register and remaining assets
See `MEDIA_ASSET_REGISTER.md` section F and `MEDIA_REQUIREMENTS_MANIFEST.md` Phase 06 additions. No asset added or bought. Needed: licensed sky or HDRI, photographic grass and clay textures, a rigged player and kit model with commercial-use proof, real net-practice footage.

## 10. Limitations and concerns
- Rendering checked in desktop Chromium with software WebGL (SwiftShader) and injected fonts. Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim.
- The video analysis workspace in the preview shows its entry state (with the filming guide open); the result state with real footage is not reproducible without a clip, and was not re-captured. Result-card styling is applied through class hooks and should be reviewed on a real clip.
- The Net Lab diagrams preview logs a React hydration warning; it appears identically in the baseline.
- Net Lab `RUN_COLOUR` gives 2, 3 and 4 runs the same lime, and the wicket colour is a model constant. Left unchanged; the legend groups them honestly as "2 to 4".
- Net Lab pitch coordinates are categorical, not metres; length bands are the midpoints of existing length values, labelled for reading only.
- `AnalyseLanding` says "a score out of 100" while the Technique Mark scale is documented differently. Wording left as is; editorial and functional review needed.
- 3D figure remains primitive geometry; realism is limited until licensed assets exist.
- Public Analysis demo: the pitch map, wagon wheel, comparison panel and 3D ground could replace static illustration there. Proposal only; no homepage file, motion or asset was touched. Needs separate creative approval.
