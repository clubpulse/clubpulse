# Analysis workflow audit (highest priority)

Audit only. Verification: S = source read; T = covered by a test; none were run in a rendered authenticated browser. Where behaviour depends on a camera, model download or Supabase storage it is marked **not exercised**.

Sources: `src/app/analyse/page.tsx`, `components/analyse/AnalyseClient.tsx` (2,399 lines), `FieldingAnalyseClient`, `NetLabClient`, `BallTrackClient`, `PitchMap`, `lib/analysis/*`.

## Journey map

1. **Entry**: `/analyse` (signed-in users get DashboardShell; signed-out users get the public `AnalyseLanding`). Modes: Technique (batting or bowling), Fielding (`?type=` throw, catch, ground), Net Lab (`?tab=netlab`, labelled "NET LAB · EARLY ACCESS"), 3D replay (`?view=3d`). Coaches see `CoachRoster mode="reviews"` instead.
2. **Recording guidance**: retake guidance and "film side-on with your whole body in frame" appear after a low-confidence result, not before filming (S). Pre-record guidance on the page was not verified in rendering. P1: show framing guidance before the camera or upload step.
3. **Selection**: file input `accept="video/*"`; camera capture `capture="environment"`; live session of `MAX_BALLS` balls.
4. **Validation**: `MAX_UPLOAD_BYTES` 500 MB; not-a-video; frame-rate detection with `LOW_FPS_MESSAGE`; `MIN_FRAMES` 10; `MIN_VISIBILITY` 0.5.
5. **Consent**: `requireUploadConsent`, `refuseIfFilmConsentMissing`, `/api/academy/v1/consent`, `/api/upload-consent` (T: `upload-consent.test.ts`, `guardian-consent.test.ts`).
6. **Processing**: in the browser (code comment: technique analysis "runs on the phone"). Person finder RTMDet plus RTMPose-m (`lib/analysis/rtm-engine.ts`: "Nothing leaves the device"). Ball tracking is also in-browser: "video not uploaded".
7. **Results**: Technique mark, per-metric rows, skeleton overlay, frame controls (Previous/Next frame, labelled scrubber), observations, drill, Academy lesson link.
8. **Saving**: results are written through `api/analysis/save-result`; sessions through `api/analysis/sessions`.
9. **History and sharing**: `/coaching-history` (My Progress), `/sessions/[id]`, `/highlights`, coach review products at `/coaches/[id]`.

## Verified messages (exact existing wording)

| Situation | Wording in source | Comment |
|---|---|---|
| Not a video | "Choose a video file." | Plain. |
| Too large | "That video is too large. Trim it to the part of the session you want checked (under 500 MB)..." | Good: says what to do. |
| Read failure | "We could not read that session. Please try again." | No cause or next step beyond retry. P2. |
| Low confidence | `LOW_CONFIDENCE_MESSAGE`: "try again: film side-on with your whole body in frame" | Good. |
| Low frame rate | `LOW_FPS_MESSAGE` | Wording not reproduced here; see EDITORIAL_AUDIT. |
| Overall score unclear | overall score hidden (`hideOverallScore`) | Honest behaviour; keep. |

## Verified functionality

- **Frame controls**: Previous frame and Next frame buttons and a scrubber with an aria label exist (S). Playback speed controls were not found in the sections read; not verified.
- **Annotations**: a skeleton overlay canvas and a clean-clip framing toggle exist. Drawing tools (lines, angles) were not found. A public claim of "annotation" would not be supported by what was read.
- **Comparison**: a comparison panel exists in source but was not traced end to end; mark as **not verified**.
- **Pitch map and ball tracking**: Net Lab only, early access. Speed is "a rough estimate"; "the frame is about one pitch wide"; there is no calibration (`lib/analysis/ball-track.ts`). The UI note reads "Release speed is a rough estimate...".
- **3D replay**: `CricketGround3D` and `ReplayViewer` render a 3D view at `/analyse?view=3d` (and `/analyse/replay` redirects there). It exists in the app even though Phase 3 removed 3D claims from public pages. Product claim decision needed (P4-07).
- **Fielding**: throw, catch and ground modes exist. Scoring definitions were not audited.
- **Coach sharing and clip privacy**: coach reviews are bookable products at `/coaches/[id]` ("Analysis review ... clip or 3D replay"). The storage path, retention and who can open a clip were **not verified** here. Net Lab uses the `net-lab-clips` bucket (`lib/net-lab/model.ts`). Open item for a privacy review; do not claim "private" in copy until confirmed.

## Findings

| ID | Sev | Finding | Complexity |
|---|---|---|---|
| P4-30 | P1 | Recording guidance appears only after a failure. Add a short pre-record checklist (side-on, whole body, steady, 50 fps or more if available). | S |
| P4-31 | P1 | `AnalyseClient.tsx` is 2,399 lines; modes, results and consent live in one component. Hard to audit and to change without regressions. | L |
| P4-07 | P1 | 3D replay exists in app, not in public copy. Decide whether to restore a verified claim. | S (copy) |
| P4-10 | P1 | Delivery speed in km/h is charted over time in My Progress although the estimate is uncalibrated. | S-M |
| P4-32 | P2 | Read failure message gives no cause. | S |
| P4-33 | P2 | Clip privacy and retention not stated in the flow; not verified in source. | M |
| P4-34 | P2 | Comparison and annotation capabilities unverified; keep out of claims. | S |
| P4-35 | P2 | No in-progress UI audited for long videos (progress, cancel). Not exercised. | M |

Failed or pending analysis states beyond the error strings above could not be exercised. Recommend a fixture with seeded `analysis_results` rows in the next phase so each state can be rendered.
