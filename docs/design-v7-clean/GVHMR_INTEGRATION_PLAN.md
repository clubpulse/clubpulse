# GVHMR integration plan (design only)

Status: **plan only. Nothing here is built, enabled or deployed.** Direct reconstruction is not live and must not be described as live or production-ready.

## 0. Restrictions that apply until the SMPL / SMPL-X commercial licence grant is formal

- Do not process any ShiftUp footage through GVHMR, including development and test footage.
- Do not bundle, upload to GitHub or other external infrastructure, ship or deploy GVHMR, SMPL or SMPL-X files, or anything generated from them.
- Keep restricted assets and generated outputs outside the ShiftUp repository. No `hmr4d_results.pt`, `.npz`, `.pkl` or `.ckpt` file is used as a fixture or committed.
- Verified for this phase: no such file is in the repository, in any commit of this branch, in any evidence archive, or in any deployable bundle (see the confirmation in the Phase 08 summary).

Facts taken from the owner (not verified by this repository): GVHMR runs locally on an Apple Silicon iMac, patched for CPU inference, via `./run.sh <video> -s` (fixed camera), writing `outputs/demo/<video name>/hmr4d_results.pt` and preview videos; about 1.3 s per frame on CPU; input expected at 30 fps, full body visible, one tracked person; reported image-space deviation of about 7 px against detected joints on a player about 405 px tall, on GVHMR's own 312-frame tennis clip. That figure is image-space alignment against a detector, not validated real-world 3D accuracy. Cricket footage has not been tested. GVHMR does not track the bat or ball.

An existing server-side wrapper is already in the repository (`netlab/netlab/gvhmr.py`, `src/lib/net-lab/contest/body.ts`, `bodyspec.ts`). It is off unless `NETLAB_GVHMR_ENABLED` is true and the user id is in `NETLAB_GVHMR_USER_IDS`, and it needs `NETLAB_GVHMR_DIR`. Action for the owner: confirm those variables are unset in production. This plan does not change that code.

## 1. Where it plugs in

The replay viewer reads a `MotionClip` (`src/lib/replay/motion-source.ts`) and does not name a pose estimator. The only active source is `pose33Source`. A future `gvhmrSource` implements `MotionSource<Input>` and produces the same `MotionClip`. The analytical engine (scores, measurements, Net Lab algorithms) keeps reading the 33-point pose and is not replaced. No new user-facing source selector is added.

### The playback contract and how a GVHMR adapter would satisfy it

| Contract field | pose33 (active) | Future GVHMR adapter |
| --- | --- | --- |
| `frames[].t` | index times the span step | frame index divided by the clip's true frame rate (30 fps expected); must be the same clock as the ball and event timeline |
| `duration`, `fps` | from the clip span, else 0.16 s per frame | frame count divided by fps; `fps` set |
| Coordinates | player frame: metres, +y up, +z towards the bowler, hips over the crease | converted into the same player frame (section 4) |
| `joints` | 33 positions | positions derived from the SMPL-X skeleton by a fixed mapping to the `pose33` layout (section 5) so existing overlays and bat placement still work, or a new named layout added to `JointLayout` |
| `rotations` | absent | per-joint local quaternions from the axis-angle body pose |
| `root` | absent | translation and orientation from global translation and orientation |
| `bodyShape` | absent | height and the `betas` vector |
| `confidence` | absent | not provided by GVHMR per joint; left absent rather than invented |
| `interpolated` | absent | set only for frames the adapter resamples, never for measured frames |
| `limitations` | listed | listed: monocular, depth and scale inferred, no bat or ball, foot contact estimated |

## 2. Trusted server-side output extraction

1. The clip is uploaded as today and a job is queued to a trusted worker (section 8 of the hosting plan). The browser never runs GVHMR and never receives `hmr4d_results.pt`.
2. The worker runs GVHMR with a fixed-camera flag for tripod footage, or the moving-camera path (needs the extra DPVO checkpoint) only where justified.
3. A small extraction script loads the `.pt` with `torch.load(..., weights_only=True)`. The existing wrapper loads with `weights_only=False`; that should be tightened before any production use because a pickle from an untrusted path can execute code. The worker, not the web app, runs it, in a sandbox with no network and no secrets.
4. The script validates shapes, finite values and frame counts, and writes only a compact JSON or binary animation record (section 8). Everything else is discarded.
5. The raw `.pt`, previews and intermediate frames are deleted after extraction (retention in the hosting plan).

## 3. Supported SMPL-X pose parameters (from the owner's description of the output)

Per frame, camera space and world space: global orientation (3, axis-angle), body pose (21 joints times 3 = 63, axis-angle), translation (3), and body shape (`betas`, per clip). Hands, jaw and eyes are not driven by GVHMR's body model and are not used. The existing wrapper already assumes 63 body-pose values and 3-value global orientation and translation, which matches this. To be verified against the real file with the owner's own non-ShiftUp sample before any code is written.

## 4. Camera space or world space; coordinates and units

- Camera space is per-frame and moves with the camera. World space is gravity-aligned and is what a replay needs.
- Plan: use world space for the replay. Use camera space only for an image-space overlay on the original video, which is a separate feature and not part of this plan.
- Convert to the player frame by: rotating so the SMPL-X up axis maps to +y (SMPL-X body models use +y up; GVHMR's world frame is gravity-aligned with y up, to be confirmed); translating so the pelvis at frame 0 is over the origin; shifting so the lowest foot vertex is on y = 0; and yawing so the front shoulder lines down the pitch as `figureSequence` already does for the 33-point pose.
- Units: SMPL-X is in metres. Metric scale is inferred from body shape, not measured, so heights and distances are approximate.

## 5. Skeletal mapping

SMPL-X body joints (pelvis, hips, knees, ankles, feet, spine1-3, neck, head, collars, shoulders, elbows, wrists) map to `pose33` indices as follows. Face landmarks (nose, eyes, ears, mouth) come from fixed offsets on the head joint. Fingers are not tracked: index, pinky and thumb points are placed from the wrist along the forearm. This keeps the existing hand and bat placement (`batFor`) working but is an approximation, and it must be marked in `limitations`.

## 6. Root translation, global orientation, rotation conversion

- Root translation: take it per frame in world space, subtract the frame-0 pelvis position, keep vertical as the height of the lowest foot above the ground.
- Global orientation: axis-angle to quaternion, then compose with the yaw that squares the stance to the pitch.
- Rotation conversion: axis-angle to quaternion by the standard exponential map, with a zero-angle guard; renormalise; enforce sign continuity between frames so interpolation takes the short path; unit-test against independently written synthetic rotations, not GVHMR output.
- Kinematic chain: local rotations are in the SMPL-X parent order; the retargeting layer (an extension of `src/lib/replay/retarget.ts`) turns them into the rig's bones. Any rig needs a rest-pose match with SMPL-X's T-pose or an explicit bind correction.

## 7. Frame synchronisation

- The motion clock must equal the video clock: `t = frame / fps` with the true capture fps (slow-motion files often report 30 fps; the existing Net Lab analyser already handles an override and this must be reused).
- Ball release and impact events are stored as frame indices; they stay on the same frame numbers so the ball path and body remain aligned.
- If GVHMR is run on a resampled 30 fps copy, the mapping back to the original frame numbers must be stored. Resampled frames are flagged `interpolated` and drawn distinctly from measured frames.

## 8. Body shape and compact representation

- Body shape: store height and `betas` per clip. Do not infer or display gender, age, ethnicity or other sensitive characteristics from them. Use a neutral body unless the user supplies a choice. Do not claim the mesh is the person's body.
- Compact animation: a JSON or binary record with `fps`, frame count, root translation (3 floats per frame), root orientation (4), 21 joint quaternions (84), quantised to 16 bits. About 91 values per frame; 300 frames is about 55 KB before compression. This is derived data from a restricted model, so its redistribution is governed by the licences (section 9).

## 9. Rendering and client-side redistribution

- Rendering path A (no restricted files in the browser): drive the existing rigged character with the compact animation record. No SMPL or SMPL-X mesh leaves the server. This still ships data derived from SMPL-X output; whether that is permitted is a licence question for the owner and counsel.
- Rendering path B: ship a skinned SMPL-X mesh as glTF. This redistributes the model itself and is **not assumed to be permitted**. Do not do it without written confirmation.
- The Grab3D model remains approved for development and prototyping only, not final production use.
- Before release, read the grant for: deployment (server-side use for a commercial product), generated outputs (whether animation derived from the model can be shown to users), model distribution, and client-side redistribution. Record the result in the asset register.

## 10. Equipment and ball tracking stay separate

GVHMR does not track the bat or ball. The bat stays placed from the forearms as now. The ball keeps its existing path and event times. Any later bat tracking is a separate source with its own contract, not folded into the body source.

## 11. Tests to write after licensing clearance

Only with independently created synthetic fixtures or the owner's own non-ShiftUp, licence-clean material: shape validation, non-finite rejection, rotation conversion round trips, frame-count and fps handling, unit and axis conversion, yaw alignment, foot grounding, and parity of the `MotionClip` shape against `pose33Clip`.

## 12. Order of work after clearance

1. Written licence grant and conditions recorded.
2. Hosting decision and benchmark (see `GPU_HOSTING_AND_COST_PLAN.md`).
3. Validation protocol on consented cricket footage (see `CRICKET_RECONSTRUCTION_VALIDATION_PLAN.md`).
4. Extraction script and contract adapter behind a flag, default off.
5. Creative and privacy review, then any user-facing exposure.
