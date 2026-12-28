# Phase 08B report: realistic 3D cricket technology (replay viewer)

Branch `design/shiftup-v7-clean`. Not merged, not deployed. Presentation work only. No creative score is claimed; this is for creative review.

## 1. What changed

- The replay viewer now renders a realistic rigged human (Grab3D "Man Base Character", CC0, AI-assisted base mesh) by default where the device supports it. The earlier primitive figure is kept as the lightweight fallback.
- New `src/lib/replay/retarget.ts` converts the existing 33-point pose into rig targets (pelvis, feet, hands, knee and elbow hints, trunk lean, head direction, bat). It only reads the pose and never changes it. Unit tests: `src/__tests__/replay-retarget.test.ts`.
- `rig.ts` gained optional knee and elbow hints (the Net Lab contest scene does not pass them, so its behaviour is unchanged) and an optional boot colour.
- `CricketGround3D.tsx` loads the rig lazily, falls back to the primitive figure if loading fails, the device reports under 3 GB memory, or in the dev-only `?figure=lite` override.
- Equipment on the realistic figure: bat, helmet with grille, pads, gloves, dark boots; ground has stumps, bails and creases. The earlier pavilion, stands, trees and particles remain removed (Phase 06B).

## 2. What was preserved

- Pose data, joints, coordinates, sequence order, depth and replay timing: `git diff` shows no change under `src/lib` other than the new `retarget.ts`; the retarget tests assert the pose is not mutated and that pelvis, wrists and ankles are the supplied landmarks.
- Existing replay, ground and figure tests are unchanged and are run in the full Jest pass.
- No new analysis mode. Only batting is supported by the replay viewer, so bowling, spin, fielding and keeping are not shown and are not simulated.
- Interpolation is not introduced by this work; frames are the existing sequence.

## 3. Measured results and limits (kept separate)

Measured in desktop Chromium with software WebGL (SwiftShader), no GPU. These are not device performance figures.

| | Lite figure | Realistic figure |
| --- | --- | --- |
| Triangles in scene | 26,056 | 95,430 |
| Draw calls | 119 | 75 |
| Model load (software WebGL) | n/a | roughly 1 to 4.8 s over runs |
| Model download | none | 2.7 MB GLB |
| Console errors, 390 px and 1100 px | 0 | 0 |
| Horizontal overflow at 390 px | none | none |

- Frame rate and interaction smoothness were not measured on a physical phone or GPU. No performance claim is made for devices.
- LOD: not implemented. The fallback is a whole-figure switch, not per-distance levels. A decimated model is a sensible next step if device testing shows a need.

## 4. Fidelity of the rendered mesh to the landmarks (honest finding)

The worst deviation between the rendered wrist or ankle and its source landmark through playback was 371 to 619 mm across runs on the synthetic fixture. The fixture's limb lengths do not match the rig's, and the rig is scaled by height only, so inverse kinematics cannot reach every landmark. The mesh therefore follows the pose approximately and must not be described as an exact body reconstruction. The value is exposed in development builds through `data-landmark-err-mm` for review. Closing the gap needs per-limb scaling or a body fitted to the person, which belongs with the proposal in section 6.

Other visible limits in the evidence: early frames have hands close to the hips (this matches the lite figure and the fixture), and the helmet grille sits slightly forward of the face.

## 5. Inclusivity and privacy

The rig is a single adult male-presenting base mesh. Skin tone, build and gender presentation are not inferred from the data and no sensitive characteristic is guessed. A neutral, more varied body set is not available here and is a requirement for production (section 7). Because the figure is a stand-in, not a scan, no likeness of a junior is created.

## 6. Proposal: direct GVHMR/SMPL reconstruction (needs owner approval)

Direct reconstruction would need a GPU host, the GVHMR checkout and checkpoints, stored body parameters per recording, and a way to deliver a skinned mesh to the browser. That is new infrastructure, storage and possibly an API, so it is not started. Correction (28 December 2026, later instruction): SMPL and SMPL-X commercial licensing is available but the formal grant is pending, which supersedes the earlier wording here and in the first Phase 08 summary that said both licences had been obtained. GVHMR is installed and working locally on the owner's machine, so installation, checkpoints and model files are no longer blockers. See `GVHMR_INTEGRATION_PLAN.md`.

## 7. Exact remaining technical requirements

Superseded by the later status update: remaining blockers are the recording of the SMPL / SMPL-X grant conditions (grant stated as held in Phase 10) and production GPU infrastructure (section H of `MEDIA_ASSET_REGISTER.md`). The Grab3D model is approved for development and prototyping only, not final production use.

## 8. Evidence

`docs/design-v7-clean/phase-08b/`: `close-{lite,realistic}-{0..3}.jpg` (desktop close-ups, positions 0, 0.35, 0.6, 0.85; the realistic 0.35 frame was blank in the capture and should be treated as missing) and `mobile-{lite,realistic}-{0..2}.jpg` (390 px). Pitch, materials and shadows are visible in each. Not covered: bowling, spin, fielding, keeping (unsupported); equipment close-ups beyond these frames; physical devices; Firefox and WebKit; screen readers.
