# Phase 4.2 Analysis workspace specification

Documentation only. Nothing here is implemented. It describes what exists, so Phase 4.2 can redesign presentation without inventing controls, metrics or behaviour. Terms follow `ANALYSIS_TERMINOLOGY_REGISTER.md`; limits follow `ANALYSIS_MEASUREMENT_LIMITATIONS.md` and `NET_LAB_MEASUREMENT_REVIEW.md`.

## Ground rules for 4.2

- Algorithms, thresholds, pose models, confidence safeguards and Net Lab calculations are not touched. Presentation only.
- No new controls, metrics or functions. A "proposed change" below is layout, order, wording or visual treatment of something that exists.
- Labels: "Technique assessment" (average of several body-position checks, with the methodology note), "Bowling elbow angle" (shoulder-elbow-wrist angle from one camera view, never a legality statement), "3D view" (tab), "3D movement visualisation" (heading), "Estimated pace" (Net Lab only, owner approval pending).
- Motion: the existing shared motion classes (`gl`, `gl-*` in `globals.css`) already stop for reduced-motion visitors. New motion must do the same.
- Eligibility: this redesign adds no eligibility rules. Junior players with the required parental consent keep every existing feature, including Analysis, Wellness, Coach AI, Academy and Scores, under the original account-lock and consent model. Wellness and Coach AI are separate from this workspace.
- Items marked **to confirm** were not read in enough detail to state as fact and need a source check at the start of 4.2.

## Source map

| Area | Source |
|---|---|
| Route and tabs | `src/app/analyse/page.tsx` (outside the dashboard layout so signed-out visitors get a landing page) |
| Landing (signed out) | `components/analyse/AnalyseLanding.tsx` |
| Workspace shell, 2D and 3D | `components/replay/ClipWorkspace.tsx`, `ClipViewToggle.tsx`, `ReplayViewer.tsx`, `ReplayEmpty.tsx`, `CricketGround3D.tsx` |
| Analysis engine UI | `components/analyse/AnalyseClient.tsx` (2399 lines; phases idle, loading, ready, recording, done) |
| Film guide and tips | `FilmGuide.tsx`, `FilmTips.tsx`, `lib/analysis/film-guide.ts`, `framing.ts` |
| Film sessions | `FilmBalls.tsx`, `lib/analysis/film-session.ts`, `session.ts` |
| Overlays and stills | `LowerThird.tsx`, `PoseFigure.tsx`, `SkeletonBeside.tsx`, `lib/analysis/pose-overlay.ts`, `phase-stills.ts` |
| Comparison | `ComparisonPanel.tsx`, `lib/analysis/compare.ts` |
| Saved sessions | `app/(dashboard)/coaching-history/page.tsx` (My Progress), `app/(dashboard)/sessions/[id]/page.tsx`, `components/sessions/SessionReportView.tsx`, `lib/analysis/session-server.ts`, `reports.ts` |
| Coach notes | `components/sessions/BallNotes.tsx` |
| Net Lab | `NetLabClient.tsx`, `NetLabDiagrams.tsx`, `BallTrackClient.tsx`, `lib/net-lab/` |
| Fielding | `FieldingAnalyseClient.tsx` |

## Cross-cutting facts

- Tabs: `AnalyseTab = 'pose' | 'net'`. `?tab=netlab` opens Net Lab; `?part=pose` is the phone Technique tab; `?view=3d` opens the 3D view; `?type=` opens Throw, Catch or Ground fielding; `?lesson=` returns to an Academy lesson.
- Coach viewing as coach with no query lands on the coach Reviews roster instead of the tools.
- Capture inputs: camera (front or rear) or video file; under 500 MB; modes (bowling, batting and others in `Mode`), hand, view (side and others in `View`), shot type (auto or a named shot). Exact value lists: **to confirm** from `lib/analysis/pose-metrics.ts`.
- Saved results go to `analysis_results` (`analysis_type 'pose'`, `result_json` with mode, overall, metrics) and `technique_sessions`.
- There is no stored pending or failed status. Failure and progress are client state in `AnalyseClient` (`error`, `progress`, `notice`, `phase`).
- Session addresses: `/sessions/[id]` and `/sessions/r-<id>`, both resolved by `loadSession(supabase, user.id, id)` which returns not found for anything the viewer does not own or may not read.
- Counts: My Progress and Home show the true total; any list is a window (Home reads the latest 30).


## 1. Landing

- **Existing source components and behaviour:** Signed-out `/analyse` renders `AnalyseLanding` (sample score ring labelled 'Example technique score', sign-up and sign-in links with `redirectTo=/analyse`). Signed-in players go straight to the workspace.
- **Available data:** None personal. A fixed sample score for illustration.
- **Supported interactions:** Read, sign up, sign in.
- **Required permissions:** Public. No account.
- **Loading, empty and error states:** Static. No loading state. No empty or error state.
- **Desktop and mobile layout requirements:** Dark, one column; heading `h1` large; two call-to-action links.
- **Existing animation behaviour:** Motion exists on the sample ring (to confirm against `AnalyseLanding.tsx`).
- **Technical limitations:** The sample score must stay labelled as an example. No claim that the score is a measured standard.
- **Proposed design changes:** Align to the app design system; one primary action; state in one line what the player needs (a phone, a clip, a side view).
- **Proposed copy changes:** Replace any speed, legality or accuracy wording with the terminology register. No new claims.

## 2. Skill selection

- **Existing source components and behaviour:** Signed-in `/analyse` shows a Fielding nav (Throw, Catch, Ground; hidden under `?part=pose`), then `ClipWorkspace` with `AnalyseClient` choices for mode, hand, view and shot type. Net Lab is a separate tab. Coaches get the Reviews roster.
- **Available data:** Mode, hand, view, shot choice held in `AnalyseClient` state.
- **Supported interactions:** Choose fielding type; choose mode, hand, view, shot ('auto' or named); switch 2D or 3D view; open Net Lab.
- **Required permissions:** Signed in. Coach-as-coach sees the roster. Free account is not sent to a paid screen for technique; Net Lab and fielding gates are **to confirm**.
- **Loading, empty and error states:** Dynamic import shows `AppRouteSkeleton`. No data to be empty.
- **Desktop and mobile layout requirements:** Desktop: chips in a row above the workspace. Mobile: chips wrap; targets at least 44px.
- **Existing animation behaviour:** Chips are static. No entrance animation.
- **Technical limitations:** Values come from `Mode`, `Hand`, `ShotChoice`, `View` types only.
- **Proposed design changes:** Group into 'What are you filming' (skill), 'Which hand', 'Camera angle'. Make the Fielding nav look like the same control family.
- **Proposed copy changes:** Plain labels from the register. 'Auto' explained once as 'we pick the shot from the clip'.

## 3. Recording guide

- **Existing source components and behaviour:** `FilmGuide` (dialog with `aria-labelledby`, Close button) and `FilmTips` (three tips: speed, light, view; phone-specific text from `platformFromUserAgent`). `framing.ts` produces a live framing hint during capture (`framingHint`).
- **Available data:** User agent platform; live framing hint; frame rate (`clipFps`).
- **Supported interactions:** Open and close the guide; focus a guide card (`guideFocus`).
- **Required permissions:** Signed in.
- **Loading, empty and error states:** Always has content. Server and first paint show the generic set, then the phone's set.
- **Desktop and mobile layout requirements:** Desktop: dialog centred. Mobile: dialog near full width.
- **Existing animation behaviour:** Tip icons use `gl-wiggle`, `gl-spin`, `gl-float`; reduced motion stops them.
- **Technical limitations:** Tips are advice, not measurement. Low frame rate lowers confidence downstream.
- **Proposed design changes:** Show the three tips before the camera opens, not only in a dialog. Keep the dialog for detail.
- **Proposed copy changes:** Tip 'speed' means film at a high frame rate, not pace measurement: reword to avoid reading as bowling speed.

## 4. Upload

- **Existing source components and behaviour:** `AnalyseClient` source switch camera or file (`source`). File must be a video; over 500 MB is refused with 'That video is too large. Trim it to the part of the session you want checked (under 500 MB).' 'Choose a video file.' when none.
- **Available data:** File metadata, `clipFps`, aspect ratio.
- **Supported interactions:** Pick file; drag target **to confirm**; switch to camera; flip camera (`facing`); countdown (`countdown`).
- **Required permissions:** Signed in. Camera permission is the browser's.
- **Loading, empty and error states:** Idle: waiting for a clip. Error text from `setError`.
- **Desktop and mobile layout requirements:** Desktop: preview beside controls. Mobile: preview full width, controls below.
- **Existing animation behaviour:** Countdown number animates (to confirm).
- **Technical limitations:** Everything is processed in the browser until saved. Clip content is not uploaded by this step except the optional highlights upload (`HIGHLIGHT_UPLOAD_ENABLED`).
- **Proposed design changes:** One clear drop and record area; show limits (size, one player, side view) before choosing.
- **Proposed copy changes:** Keep the existing refusal messages. No new limits.

## 5. Processing

- **Existing source components and behaviour:** `phase` 'loading' while models load; `progress` number while frames are read; far-distance read has its own notice (`farNotice`). Result of the check is `phase 'done'`.
- **Available data:** Progress fraction (null when unknown); model name is internal.
- **Supported interactions:** Cancel or retry **to confirm**.
- **Required permissions:** Signed in.
- **Loading, empty and error states:** Loading and progress states exist; no stored pending record.
- **Desktop and mobile layout requirements:** Progress bar in the workspace area on both sizes.
- **Existing animation behaviour:** Progress animates; must respect reduced motion.
- **Technical limitations:** Time depends on the device. No server queue.
- **Proposed design changes:** Show stage words (loading the reader, reading frames, checking positions) only if they already exist as states; do not invent stages.
- **Proposed copy changes:** Calm copy. No time promises.

## 6. Failed analysis

- **Existing source components and behaviour:** `setError(...)`: no action found (`outcome.problem === 'no-action'`), far-distance 'unsure', file errors, `clipError(err)` from `lib/analysis/clip-read.ts`, permission denied for the camera.
- **Available data:** Error string only.
- **Supported interactions:** Retry by choosing another clip or filming again.
- **Required permissions:** Signed in.
- **Loading, empty and error states:** Error state is plain text today; it has no stored record, so it is not in history.
- **Desktop and mobile layout requirements:** Message above the workspace on both sizes.
- **Existing animation behaviour:** None.
- **Technical limitations:** Pose reading can fail on poor light, framing or distance. Reasons shown are the existing messages only.
- **Proposed design changes:** Pair each message with the specific tip it relates to (existing tips only) and a single 'Try again' action.
- **Proposed copy changes:** Messages in plain words, no blame, no technical terms.

## 7. Insufficient-confidence results

- **Existing source components and behaviour:** A technique assessment needs at least three clear readings (`MIN_CLEAR_METRICS = 3`). Metrics with low confidence are excused (`metric-confidence.ts`) and are not averaged. The note text is `TECHNIQUE_ASSESSMENT_NOTE`.
- **Available data:** Per-metric confidence; count of clear readings.
- **Supported interactions:** None beyond reading.
- **Required permissions:** Signed in.
- **Loading, empty and error states:** When fewer than three are clear the result must say so rather than show a mark (**confirm exact current behaviour** in `AnalyseClient`).
- **Desktop and mobile layout requirements:** Same result area.
- **Existing animation behaviour:** None.
- **Technical limitations:** Single-camera angles, small player size and occlusion reduce confidence. Confidence safeguards must not be hidden or softened.
- **Proposed design changes:** Give 'not enough clear readings' its own designed state, with the filming tips that would help.
- **Proposed copy changes:** Never display a number the engine did not produce.

## 8. Video review

- **Existing source components and behaviour:** `ClipWorkspace` with `ReplayViewer`: 2D clip with skeleton overlay (`pose-overlay.ts`, `paintOverlay`), frame stepping (`frameAt`), zoom (`zoomBox`), phase stills (`LowerThird`, `phase-stills.ts`), `SkeletonBeside` and `PoseFigure` for a side-by-side figure.
- **Available data:** Landmarks per frame, frame index, aspect, zoom box, highlights chosen by `pickHighlights`.
- **Supported interactions:** Play and pause, step frames, zoom, toggle highlights (`highlightsVisible`), switch 2D or 3D.
- **Required permissions:** Signed in, own clip.
- **Loading, empty and error states:** Empty until a clip is read. Replay empty copy: 'Film closer to see your 3D view'.
- **Desktop and mobile layout requirements:** Desktop: video large with measures beside it. Mobile: video on top, measures below, controls at least 44px.
- **Existing animation behaviour:** Overlay draws per frame; smoothing exists (`smoothOverlayFrame`).
- **Technical limitations:** Pixel-space angles from one camera. Overlay positions are estimates.
- **Proposed design changes:** Give the video the dominant area; keep controls in one bar; show the time badge consistently.
- **Proposed copy changes:** Label overlay as 'body points found in your clip'.

## 9. Technical observations

- **Existing source components and behaviour:** Metric list in `AnalyseClient` from `MetricResult[]` (`pose-metrics.ts`), strongest and weakest measure (`strongestMeasure`, `strengthPhrase`), `score-breakdown.ts`, `coaching-causes.ts`.
- **Available data:** Per metric: label, value, ideal range, tolerance, 0 to 100 mark, confidence.
- **Supported interactions:** Tap a measure to focus its frame (**to confirm**).
- **Required permissions:** Signed in.
- **Loading, empty and error states:** Empty before a result. Excused metrics shown as unreliable (**to confirm** wording).
- **Desktop and mobile layout requirements:** Desktop: list beside video. Mobile: list under video.
- **Existing animation behaviour:** Bars animate (to confirm).
- **Technical limitations:** Marks compare a body position with a coaching rule of thumb, not a measured standard.
- **Proposed design changes:** Order by what matters to the player; keep the range visible beside each value.
- **Proposed copy changes:** Use register names. 'Bowling elbow angle' stays free of legality wording.

## 10. Measurement explanations

- **Existing source components and behaviour:** `lib/analysis/terminology.ts` (names and notes), `ANALYSIS_MEASUREMENT_LIMITATIONS.md`. The technique assessment note is in the app today.
- **Available data:** Static text.
- **Supported interactions:** Expand or collapse **to confirm**.
- **Required permissions:** Signed in.
- **Loading, empty and error states:** Always available.
- **Desktop and mobile layout requirements:** Inline under the mark; on mobile an expandable row.
- **Existing animation behaviour:** None.
- **Technical limitations:** Must match the engine: average of non-excused metrics, needs at least three clear readings, ranges are rules of thumb, one camera angle.
- **Proposed design changes:** One explanation pattern reused for every measure.
- **Proposed copy changes:** Plain language, no percentages of certainty that the engine does not compute.

## 11. 3D movement visualisation

- **Existing source components and behaviour:** `CricketGround3D` inside `ReplayViewer`, opened by the '3D view' tab or `?view=3d`. Heading '3D movement visualisation'. A figure is drawn from the clip's body points (`lib/replay/figure.ts`, `clip.ts`), scaled to an assumed 1.75 m height, on a drawn stylised ground. Newer models give picture points only, so the body is flat.
- **Available data:** Body points, assumed height, drawn ground.
- **Supported interactions:** Drag to turn; pinch or scroll to zoom. Nothing else.
- **Required permissions:** Signed in; the viewer is code-split and loads on demand (`replay-3d-load` tests).
- **Loading, empty and error states:** Skeleton while loading ('Loading the 3D movement visualisation'). Empty: 'Film closer to see your 3D view'.
- **Desktop and mobile layout requirements:** Desktop: same panel as 2D. Mobile: full width, touch gestures.
- **Existing animation behaviour:** Orbit and zoom only. No autoplay claims.
- **Technical limitations:** Depth is not measured; scale is assumed; it is a visual aid, not a measurement and not the recorded footage.
- **Proposed design changes:** Keep caption wording. Place the 2D and 3D tabs consistently.
- **Proposed copy changes:** No public 3D marketing claims in 4.2.

## 12. Comparison

- **Existing source components and behaviour:** `ComparisonPanel` and `compare.ts`: `compareAnalyses` against the previous like-for-like analysis (`sameKind`: mode, view, shot type), change noticeable at 4 points (`NOTICEABLE`), `trendOver` needs 3 earlier results (`TREND_MIN`), direction improving, slipping, steady or mixed. Pro reference clips via `pro-clip-adapter.ts`, `reference.ts` (**confirm scope**).
- **Available data:** Saved analyses of the same kind; verdict better, worse or same per metric.
- **Supported interactions:** Read only.
- **Required permissions:** Own saved analyses.
- **Loading, empty and error states:** No previous result: 'idle' or empty comparison. Loading state `compare.state`.
- **Desktop and mobile layout requirements:** Desktop: panel under measures. Mobile: stacked.
- **Existing animation behaviour:** None.
- **Technical limitations:** Only like-for-like clips compare. Small changes are called the same.
- **Proposed design changes:** Show the kind being compared (`describeKind`) in the heading.
- **Proposed copy changes:** 'Better' and 'worse' stay limited to the measured mark, not to quality of technique.

## 13. Analysis history

- **Existing source components and behaviour:** `/coaching-history` titled 'My Progress' lists sessions (links `/sessions/<param>`); `/sessions` redirects there. `progressByKind`, `reports.ts` give per-kind progress. Home shows true total and a recent window.
- **Available data:** Sessions from `technique_sessions` and `analysis_results`; the list reads a limited window while the total is counted separately (**confirm the exact limit** on this page).
- **Supported interactions:** Open a session; start new analysis.
- **Required permissions:** Own sessions only; `loadSession` enforces ownership.
- **Loading, empty and error states:** Empty state with 'Start' link to `/analyse`.
- **Desktop and mobile layout requirements:** List rows with 12px gaps; full width on mobile.
- **Existing animation behaviour:** None.
- **Technical limitations:** A window is not a total: the page must say when it shows a subset.
- **Proposed design changes:** Group by kind; show date, kind, mark; one primary 'New analysis' action.
- **Proposed copy changes:** Use the same count wording as Home (total, then recent).

## 14. Recommended practice

- **Existing source components and behaviour:** Coaching text per analysis: `coaching` state (`idle`, `loading`, `ready`; text and `SimpleRead` summary) in `AnalyseClient`, saved as `coaching_paragraph`. `coaching-causes.ts` supplies reasons. Academy lessons are reached by `?lesson=`. Whether an automatic drill list exists beyond this text is **to confirm**; none is assumed.
- **Available data:** Coaching paragraph, summary, causes.
- **Supported interactions:** Read; open linked lesson (existing links only).
- **Required permissions:** Signed in, under the existing account-lock and parental consent rules. No new age restriction is introduced. Coach AI is separate from this workspace.
- **Loading, empty and error states:** Loading and empty states exist for the paragraph.
- **Desktop and mobile layout requirements:** Under measures on both sizes.
- **Existing animation behaviour:** None.
- **Technical limitations:** Text is generated by the existing pipeline. Prompts and models are not to be changed.
- **Proposed design changes:** Move the practice suggestion directly under the weakest measure it refers to.
- **Proposed copy changes:** No new promised outcomes.

## 15. Coach review and sharing

- **Existing source components and behaviour:** `SessionReportView` with `viewer: 'player' | 'coach'`; a linked coach can add notes by ball (`NoteComposer`), the player reads and hears them (`CoachNotes`). Coach Reviews roster on `/analyse`. Highlight upload only when `HIGHLIGHT_UPLOAD_ENABLED`.
- **Available data:** Notes per ball (`ball-notes.ts`, `BallNotes.tsx`), session report, balls with scores.
- **Supported interactions:** Coach adds notes; player reads. Sharing beyond the linked coach is **to confirm**; none is assumed.
- **Required permissions:** Coach must be linked (squad or confirmed relationship) and a real coach or club admin; migration `20261218000001_ball_coach_notes.sql` defines who may write. Juniors follow existing consent rules.
- **Loading, empty and error states:** Note dot shows 'Has a coach note'. Empty: no notes.
- **Desktop and mobile layout requirements:** Desktop: notes beside the selected ball. Mobile: notes below.
- **Existing animation behaviour:** None.
- **Technical limitations:** Permissions are enforced by row security and `loadSession`. Not to be altered.
- **Proposed design changes:** Make coach notes and the ball selection read as one panel.
- **Proposed copy changes:** Say who can see notes.

## Open points for the owner

1. Net Lab pace presentation correction (see `NET_LAB_MEASUREMENT_REVIEW.md`).
2. Whether Analysis history should show failed attempts (today none are stored).
3. Whether a drill list should exist (none is assumed here).
4. Merge order: the safeguarding change (PR #383, from main) is independent of this specification and of the design stack.

## Not verified

Authenticated rendering, 1440px and 390px layouts, physical phone, Firefox, WebKit, screen reader. Items marked **to confirm** need a source check before 4.2 starts.

## Implementation status
Not started. Phase 4.2 implementation is blocked until the authenticated environment can render the existing Analysis experience (baseline screenshots at 1440 and 390 are required first). See AUTHENTICATED_TEST_ENVIRONMENT.md section 0. The "to confirm" items in this specification remain open and must be resolved before any visual work.
