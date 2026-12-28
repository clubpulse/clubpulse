# SHIFTUP V7 Phase 06B: performance workspace, 3D environment and GVHMR audit

Branch `design/shiftup-v7-clean`. Presentation only. Not merged, not deployed.

## 1. Implementation commits
Phase 06 (workspace, diagrams, ground materials): `0538f800`, evidence `8790cee1`. Phase 06B changes are in the commits recorded in the delivery message.

## 2. Screenshots
`phase-06/before` and `phase-06/after` (six widths) cover video analysis entry, pose figure and comparison, ball tracking, pitch maps, Net Lab, wagon wheel, 3D replay and empty states. `phase-06b/after-env` holds the 3D replay after the environment clean-up at 2x device scale and six widths.

## 3. Recordings
`phase-06/recordings` (before and after, Phase 06) and `phase-06b/recordings` (after, current environment): 3D replay play, pitch-map trajectory, Net Lab diagrams, identical fixture input.

## 4. GVHMR implementation and compatibility summary
- GVHMR is not installed in this workspace: no checkout, checkpoints, SMPL body model files or outputs exist here, and it needs a GPU server. I could not run it or render an SMPL mesh. Nothing was fabricated.
- A working server-side path already exists (`netlab/netlab/gvhmr.py`, flag-gated by `NETLAB_GVHMR_ENABLED` and user ids). It returns SMPL motion (global orient, body pose, translation, release and impact frames). `src/lib/net-lab/contest/body.ts` turns that into joint positions for the Net Lab contest scene, where a rigged human model is already used as a presentation layer, with a pose-based fallback when GVHMR gives nothing.
- The replay viewer (`CricketGround3D`) is driven by the existing 33-point pose. Compatibility finding: SMPL's 24-joint skeleton can be mapped to those points (hips, knees, ankles, shoulders, elbows, wrists, head), so a skinned mesh could be driven as a presentation layer, but it needs (a) the confirmed licensed mesh and (b) a retargeting layer. Neither exists, and attaching GVHMR motion to the replay viewer would change what data it plays, so it is proposed, not implemented.
- Proposed integration for owner approval: when a stored GVHMR result exists for a clip, offer a "body model" view in the replay viewer using the contest rig, labelled "estimated from video". Pose, joints, measurements and replay timing remain the existing ones; the existing view stays the default.
- Licence status and gaps (SMPL terms, licence version, AI-assisted Grab3D model) are in `MEDIA_ASSET_REGISTER.md` section G.

## 5. Technical visualisation improvements (06 and 06B)
Net Lab and ball-tracking pitch maps with creases, stumps and labelled length bands; wagon wheel with orientation labels and legends; Carbon comparison panel with labelled bars; pose figure surface; footage-first analysis workspace with Graphite controls and amber result cards. 3D replay: removed pavilion, stands, sight screen and trees; graded dark horizon and fog; neutral key light; thicker shin pads and a helmet grille; procedural turf and clay; ACES tone mapping; mobile pixel ratio cap and smaller shadow map. Rendering never changes measurement values.

## 8. Feature and measurement preservation
No change under `src/lib`, API routes, tracking, calibration, schemas, eligibility or entitlements. Ground geometry constants, creases, stump positions, camera controls and replay timing are untouched.

## 9. Tests
tsc, eslint, lint:emoji and lint:stack clean. Full Jest result is recorded in the final delivery message (run once for both workstreams).

## 10. Outstanding limitations
- No physical phone, Firefox, WebKit or screen-reader testing; software WebGL only; injected fonts.
- The replay figure is still primitive geometry, not an anatomical mesh. Realistic human representation is blocked on licensed mesh and retargeting (section 4).
- The video analysis result state cannot be reproduced in the preview without a real clip.
- Functional concerns (not changed): AnalyseLanding "out of 100" wording; Net Lab run colours; StreakCard not on production Home; hydration warning in the Net Lab diagrams preview (also on baseline).
