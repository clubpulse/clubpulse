# Cricket reconstruction validation plan (protocol only)

Status: **protocol only. No cricket footage is to be processed through GVHMR until the owner releases the work.** The SMPL / SMPL-X grant is stated as held (28 December 2026) but its conditions are not yet recorded. Nothing here has been run. Cricket footage has not been tested.

## 1. Purpose

Decide, with evidence, whether direct body reconstruction is good enough for cricket batting and bowling to show in the replay, and for what. Image-space agreement on tennis does not establish cricket suitability or real-world 3D accuracy.

## 2. Preconditions

- Conditions of the formal licence grant recorded in the asset register, and the owner's release.
- Written, informed consent from every person filmed. No junior footage in the first round. For juniors later: parent or guardian consent, safeguarding lead sign-off, club agreement, and the retention rules in the hosting plan.
- Footage stored and processed in an approved location, kept out of the repository.
- A pre-registered analysis plan (this document) fixed before the data is looked at.

## 3. Footage design

Each clip: 30 fps or higher (record 60 fps where possible and resample), full body in frame, one tracked person, fixed tripod camera unless a moving-camera test is the point, lit for clear limbs, plain clothing and also whites, helmet on and off for batters.

| Factor | Levels |
| --- | --- |
| Skill | defensive batting; front-foot drives (straight, cover, on); pulls and cuts; sweeps and reverse sweeps; back-foot shots; batting footwork (down the pitch, back and across); pace bowling; spin bowling |
| View | front-on, side-on, rear (behind the batter or bowler), and one oblique |
| Handedness | right-handed and left-handed players, same shots |
| Body proportions | at least three clearly different builds and heights, including shorter and taller players, with player-supplied height and segment lengths |
| Challenges | self-occlusion (bat across body, bowling arm behind the head), pads and helmet, fast arm speed, wide clothing, low light, a second person entering the frame, partial exit from frame, camera shake |

Target sample for a first pass: 6 players, 8 shot or delivery types, 4 views, 2 repeats, which is about 380 clips before exclusions. Smaller pilot first (12 clips) to find breakages.

## 4. Metrics (kept separate; do not combine into one score)

Do not compare image-space pixel errors directly with the existing mesh-to-landmark millimetre deviations (Phase 08B). They measure different things in different spaces.

| # | Metric | Definition | Reported as |
| --- | --- | --- | --- |
| 1 | Image-space reprojection error | Distance in pixels between the reprojected reconstructed joints and an independent 2D reference (manual labels on sampled frames, or a second detector not used in the reconstruction) | pixels, median, 90th percentile, per joint |
| 2 | Normalised image-space error | Metric 1 divided by the person's pixel height in that frame | fraction of height, so it can be compared across distances and cameras |
| 3 | Joint-angle agreement | Elbow, knee, hip, shoulder, trunk lean and front-knee angles against the existing 33-point pose and against manual or marker references where available | degrees, mean absolute difference and limits of agreement; Bland-Altman style |
| 4 | Temporal stability | Frame-to-frame jitter of stationary joints; high-frequency energy; unexpected jumps | mm per frame or degrees per frame; counts of jumps above a threshold |
| 5 | Foot sliding | Horizontal movement of a foot while it is classed as planted | millimetres per planted frame and per stride |
| 6 | Limb-length consistency | Variation of each bone length across frames of one clip, and against the player's measured segment length | percent coefficient of variation; percent error against tape measurements |
| 7 | Frame synchronisation | Lag between reconstruction and video events (ball release, impact, front-foot landing), marked manually | frames and milliseconds |
| 8 | Processing reliability | Rate of completed runs, wrong-person tracking, dropped frames, crashes, runs over the time budget | percentages, with reasons |
| 9 | Actual 3D accuracy | Only where independent 3D ground truth exists (marker-based motion capture, or a calibrated multi-camera setup). Joint position error and angle error against ground truth | millimetres and degrees |

Metrics 1 to 8 describe agreement with images and consistency, not true 3D accuracy. Only metric 9 does, and without independent ground truth the report must say real-world 3D accuracy is not established.

## 5. Procedure

1. Pre-register thresholds for "usable for presentation" and "usable for analysis" before running. Suggested starting points, to be agreed, not claims: normalised image-space median under 2 percent of height; planted-foot slide under 30 mm per stride; limb-length variation under 3 percent; sync error within one frame.
2. Calibrate each setup: record camera height, distance, lens, fps, tripod, and the player's height and segment lengths.
3. Run reconstruction on each clip once with fixed settings. No per-clip tuning. Record software versions and hardware.
4. Run the existing 33-point pose on the same clips as the comparison baseline.
5. Compute metrics by factor (shot type, view, handedness, build, challenge) and overall. Report failures, not just averages.
6. Review a stratified sample of clips by eye in the replay with two reviewers; record disagreements.
7. Independent ground truth subset: a small number of clips captured simultaneously with marker-based or multi-camera 3D where such facilities can be accessed without new spending.

## 6. Reporting rules

- State what was measured, in what space, on how many clips and players.
- Show failures and the worst cases.
- Separate "looks plausible" from "agrees with images" from "agrees with 3D ground truth".
- Do not infer or report any sensitive characteristic of a player. Do not describe the mesh as an exact body.
- A pass on batting does not imply a pass on bowling or the reverse.
- No production claim comes from this protocol. It informs a creative and safeguarding review.

## 7. Known risks to test explicitly

Bat and arm occlusion, bowling arm at high speed, rear view where left and right are ambiguous, helmets altering the head, long trousers and pads hiding knees, left-handed mirroring errors, a non-batter in frame, and scale ambiguity for very short or tall players.


Update (28 December 2026, 23:16): owner re-confirms GVHMR registration complete, Ultralytics Enterprise Licence held, SMPL and SMPL-X formal commercial licences held; GVHMR works on the owner's iMac at `~/Code/GVHMR` with CPU inference about 1.3 seconds per frame. The grant conditions are still not recorded here (the documents have not been supplied); the checklist is in `phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`, Step 1. Phase 10D is prepared and awaiting explicit owner approval. Restrictions on footage processing, wrapper activation, GPU provisioning, spend, merge and deploy are unchanged.

Update (29 December 2026, 15:11): owner makes a formal declaration that SHIFTUP holds the necessary commercial permissions to use the complete GVHMR, SMPL and SMPL-X modules without licensing restrictions on the intended commercial implementation. Commercial licensing approval is CLOSED as a blocker and is not asked about again. Local GVHMR processing, SMPL/SMPL-X reconstruction, existing checkpoints, cricket testing on consented footage, motion conversion, realistic rendering, 3D replay integration and development-only demonstrations are authorised. Remaining safeguards, unchanged: footage consent, privacy, safe model-output handling (pickle validation) and technical validation; estimated reconstruction is never described as exact motion capture; no paid GPU, production deployment, migration or production flag change. The owner also approves commercially cleared AI-assisted 3D assets for development and prototyping; the Grab3D CC0 model stays an interim asset and is not automatically the final production model.
