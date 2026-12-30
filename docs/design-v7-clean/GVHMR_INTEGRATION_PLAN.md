# GVHMR integration plan (design only)

Status: **plan only. Nothing here is built, enabled or deployed.** Direct reconstruction is a separate deferred technical workstream. It is not live and must not be described as live or production-ready. Revised in Phase 09 (see 'Corrections applied in Phase 09' at the end). Production feature-flag verification (`NETLAB_GVHMR_ENABLED`, `NETLAB_GVHMR_USER_IDS`) is recorded as outstanding until independently confirmed; this repository cannot confirm it.

## 0. Restrictions that remain in force

Phase 10 update: the owner states the formal SMPL / SMPL-X commercial licence grant is now held. Its conditions (deployment, generated outputs, model distribution, client-side redistribution) are not yet recorded in the repository, and the Phase 10 brief still forbids processing ShiftUp footage, activating the wrapper, building direct reconstruction and provisioning GPUs. The restrictions below therefore stay until the owner releases the work.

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
| `joints` | 33 positions | positions on a new named body-only layout added to `JointLayout` (section 5), not padded to the 33-point layout with invented finger points; the existing overlays and bat placement that need only wrists and elbows keep working |
| `rotations` | absent | per-joint local quaternions from the axis-angle body pose |
| `root` | absent | translation and orientation from global translation and orientation |
| `bodyShape` | absent | height and the `betas` vector |
| `confidence` | absent | not provided by GVHMR per joint; left absent rather than invented |
| `interpolated` | absent | set only for frames the adapter resamples, never for measured frames |
| `limitations` | listed | listed: monocular, depth and metric scale inferred and approximate, no fingers, no bat or ball, bat placement illustrative |

## 2. Trusted server-side output extraction

1. The clip is uploaded as today and a job is queued to a trusted worker (section 8 of the hosting plan). The browser never runs GVHMR and never receives `hmr4d_results.pt`.
2. The worker runs GVHMR with a fixed-camera flag for tripod footage, or the moving-camera path (needs the extra DPVO checkpoint) only where justified.
3. Validate before deserialising. A `.pt` file is a pickle; loading it can run code. The worker must (a) accept the file only from the job's own working directory, written by the worker's own GVHMR process, never from a user-supplied path; (b) check size, an expected zip or archive structure and a checksum recorded when GVHMR finished; (c) load only inside a sandbox with no network, no secrets and no write access outside a scratch directory. Do not use `weights_only=False` in production. Safer alternatives to investigate, in order: (i) `torch.load(..., weights_only=True)` with an explicit allow-list of safe globals (`torch.serialization.add_safe_globals`) so only tensors, dicts and numpy scalars load, and fail closed otherwise; (ii) have the GVHMR process itself write the needed arrays (`smpl_params_global`, `betas`, `fps`, frame count) to `.npz` with `allow_pickle=False`, or to `safetensors`, so the extractor never unpickles; (iii) a patch to GVHMR's own output step. The choice is made against the real file structure, using the owner's non-ShiftUp sample, after licensing clearance. The existing wrapper (`netlab/netlab/gvhmr.py`) still uses `weights_only=False`; it stays inactive and must be changed before any activation. The worker, not the web app, runs the extractor.
4. The script validates shapes, finite values and frame counts, and writes only a compact JSON or binary animation record (section 8). Everything else is discarded.
5. The raw `.pt`, previews and intermediate frames are deleted after extraction (retention in the hosting plan).

## 3. Supported SMPL-X pose parameters (from the owner's description of the output)

Per frame, camera space and world space: global orientation (3, axis-angle), body pose (21 joints times 3 = 63, axis-angle), translation (3), and body shape (`betas`, per clip). Hands, jaw and eyes are not driven by GVHMR's body model and are not used. The existing wrapper already assumes 63 body-pose values and 3-value global orientation and translation, which matches this. To be verified against the real file with the owner's own non-ShiftUp sample before any code is written.

## 4. Camera space or world space; coordinates and units

- Camera space is per-frame and moves with the camera. World space is gravity-aligned and is what a replay needs.
- Plan: use world space for the replay. Use camera space only for an image-space overlay on the original video, which is a separate feature and not part of this plan.
- Convert to the player frame with one rigid transform for the whole clip: a fixed rotation so the SMPL-X up axis maps to +y (to be confirmed against the file), a fixed translation putting the frame-0 pelvis over the origin, and a fixed yaw so the stance squares to the pitch. The same transform is applied to every frame, so real body rotation and root movement are preserved exactly; nothing is re-fitted per frame.
- Units: SMPL-X is in metres. Metric scale is inferred from the body-shape parameters and the monocular image, not measured. Heights, stride lengths and distances are approximate and must be labelled approximate wherever shown. Image-space alignment (the owner's roughly 7 px on a roughly 405 px player) is not validated 3D accuracy and is never presented as such.

## 5. Skeletal mapping

SMPL-X body joints (pelvis, hips, knees, ankles, feet, spine1-3, neck, head, collars, shoulders, elbows, wrists) map to `pose33` indices as follows. Face landmarks (nose, eyes, ears, mouth) would need fixed offsets on the head joint; those are illustrative and are marked as such. **Finger positions are not tracked by GVHMR and must not be invented.** The `pose33` layout has index, pinky and thumb points; for a reconstruction source they are left unset (the contract allows a joint to be absent for a layout slot) and consumers that need a hand position use the wrist only. Existing bat placement (`batFor`) reads wrists and elbows, which the source does provide. If a consumer requires all 33 slots, a new named layout (for example `smplx-body`) is added instead of fabricating hand points.

## 6. Root translation, global orientation, rotation conversion

- Root translation: taken per frame in world space, minus the single frame-0 pelvis offset. The vertical component is kept as GVHMR produced it. **No per-frame foot grounding or foot-lock is applied**, because that would distort real movement (jumps, slides, dragging a back foot). If the clip as a whole sits visibly above or below the pitch, one constant vertical offset for the whole clip may be applied, recorded in the clip's metadata and shown as an alignment choice, never per frame.
- Global orientation: axis-angle to quaternion, then the same fixed whole-clip yaw as above. Orientation and rotation of the body through the shot are preserved as produced.
- Rotation conversion: axis-angle to quaternion by the standard exponential map, with a zero-angle guard; renormalise; enforce sign continuity between frames so interpolation takes the short path; unit-test against independently written synthetic rotations, not GVHMR output.
- Kinematic chain: local rotations are in the SMPL-X parent order; the retargeting layer (an extension of `src/lib/replay/retarget.ts`) turns them into the rig's bones. Any rig needs a rest-pose match with SMPL-X's T-pose or an explicit bind correction.

## 7. Frame synchronisation

- Keep two clocks and never mix them. **Capture time** is the source video's own timestamp for each frame (`capture_t = source frame index / true capture fps`, using the existing Net Lab fps override for slow-motion files that report 30 fps). **Playback time** is how the viewer plays it (the existing replay speed and 2 to 8 second window). The contract's `t` carries capture time; playback scaling is applied only by the viewer.
- Preserve the source timestamps. If GVHMR is run on a resampled 30 fps copy, store an explicit mapping from each resampled frame to the original frame index and capture time. Frames the resampler made up are flagged `interpolated` and drawn distinctly from measured frames; measured frames are never flagged.
- Ball release and impact events remain in the source video's frame numbers and are looked up through the same mapping, so ball path and body stay aligned.

## 8. Body shape and compact representation

- Body shape: store `betas` per clip and an approximate height (inferred metric scale, labelled approximate). Do not infer or display gender, age, ethnicity or other sensitive characteristics from them. Use a neutral body unless the user supplies a choice. Do not claim the mesh is the person's body.
- Compact animation: a JSON or binary record with `fps`, frame count, root translation (3 floats per frame), root orientation (4), 21 joint quaternions (84), quantised to 16 bits. About 91 values per frame; 300 frames is about 55 KB before compression. This is derived data from a restricted model, so its redistribution is governed by the licences (section 9).

## 9. Rendering and client-side redistribution

- Rendering path A (no restricted files in the browser): drive the existing rigged character with the compact animation record. No SMPL or SMPL-X mesh leaves the server. This still ships data derived from SMPL-X output; whether that is permitted is a licence question for the owner and counsel.
- Rendering path B: ship a skinned SMPL-X mesh as glTF. This redistributes the model itself and is **not assumed to be permitted**. Do not do it without written confirmation.
- The Grab3D model remains approved for development and prototyping only, not final production use.
- Before release, read the grant for: deployment (server-side use for a commercial product), generated outputs (whether animation derived from the model can be shown to users), model distribution, and client-side redistribution. Record the result in the asset register.

## 10. Equipment and ball tracking stay separate

GVHMR does not track the bat or ball. Bat placement from the forearms is **illustrative equipment placement, not measured movement**, and must be labelled that way in any reconstruction view and in `limitations`. The ball keeps its existing path and event times from the existing analysis. Any later bat tracking is a separate source with its own contract, not folded into the body source.

## 11. Tests to write after licensing clearance

Only with independently created synthetic fixtures or the owner's own non-ShiftUp, licence-clean material: shape validation, non-finite rejection, rotation conversion round trips, frame-count and fps handling, unit and axis conversion, yaw alignment, foot grounding, and parity of the `MotionClip` shape against `pose33Clip`.

## 12. Order of work after clearance

1. Written licence grant and conditions recorded.
2. Hosting decision and benchmark (see `GPU_HOSTING_AND_COST_PLAN.md`).
3. Validation protocol on consented cricket footage (see `CRICKET_RECONSTRUCTION_VALIDATION_PLAN.md`).
4. Extraction script and contract adapter behind a flag, default off.
5. Creative and privacy review, then any user-facing exposure.

## Corrections applied in Phase 09 (28 December 2026)

1. Finger positions are not invented (section 5).
2. Illustrative equipment placement is distinguished from measured movement (sections 5 and 10).
3. Body rotation and root movement are preserved through one rigid whole-clip transform (sections 4 and 6).
4. No artificial per-frame foot grounding (section 6).
5. Source video timestamps and explicit resampling mappings are preserved; capture time and playback time are separate (section 7).
6. Inferred metric scale is treated as approximate (sections 4 and 8).
7. Worker-generated outputs are validated before deserialisation, and safe alternatives to `weights_only=False` are listed (section 2).
8. Image-space alignment is not presented as validated 3D accuracy (sections 0 and 4).
9. The existing analytical engine is unchanged; the existing wrapper stays inactive; production flag verification is outstanding.


Update (28 December 2026, 23:16): owner re-confirms GVHMR registration complete, Ultralytics Enterprise Licence held, SMPL and SMPL-X formal commercial licences held; GVHMR works on the owner's iMac at `~/Code/GVHMR` with CPU inference about 1.3 seconds per frame. The grant conditions are still not recorded here (the documents have not been supplied); the checklist is in `phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`, Step 1. Phase 10D is prepared and awaiting explicit owner approval. Restrictions on footage processing, wrapper activation, GPU provisioning, spend, merge and deploy are unchanged.

Update (29 December 2026, 15:11): owner makes a formal declaration that SHIFTUP holds the necessary commercial permissions to use the complete GVHMR, SMPL and SMPL-X modules without licensing restrictions on the intended commercial implementation. Commercial licensing approval is CLOSED as a blocker and is not asked about again. Local GVHMR processing, SMPL/SMPL-X reconstruction, existing checkpoints, cricket testing on consented footage, motion conversion, realistic rendering, 3D replay integration and development-only demonstrations are authorised. Remaining safeguards, unchanged: footage consent, privacy, safe model-output handling (pickle validation) and technical validation; estimated reconstruction is never described as exact motion capture; no paid GPU, production deployment, migration or production flag change. The owner also approves commercially cleared AI-assisted 3D assets for development and prototyping; the Grab3D CC0 model stays an interim asset and is not automatically the final production model.
