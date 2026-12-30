# Local GVHMR cricket pilot: runbook

Scope: development only, local CPU/Apple Silicon, no GPU spend, no production flags, no model files or outputs committed or deployed. Licensing is declared closed by the owner.

## Inputs
Consented adult clips only: 3 batting (side-on, front-on, one with camera on a tripod) and 3 bowling (side-on, behind arm, one run-up). 5 to 10 s each, whole body in frame, good light. Record each in `CONSENT_RECORD.md` before running it. Keep clips and outputs outside the repository.

## Run (on the iMac, from `~/Code/GVHMR`)
`./run.sh /path/to/clip.mp4 -s` for a tripod camera, without `-s` for a moving camera. Outputs land in `outputs/demo/<clip>/` (`hmr4d_results.pt`, in-camera and global render videos).

## Evaluate (per clip, written in the pilot report)
- Image-space alignment: overlay the in-camera render on the source; report where it drifts. This is not 3D accuracy.
- 3D plausibility: foot contact and sliding, root path, ground height, joint limits, bowling arm rotation, batting stance rotation. Judged by eye against the clip, plus numeric checks (frame-to-frame joint jitter, bone length consistency). No claim of millimetre accuracy without independent ground truth.
- Temporal stability and timestamps: confirm frame count and source timestamps map one to one.
- Failure cases: occlusion by the bat or non-striker, loose clothing, far camera.
- Not reconstructed and not to be invented: fingers, bat, ball.

## Conversion plan (after approval of outputs)
Read `smpl_params_global` (global_orient, body_pose, transl, betas) and map to the existing swappable motion-source interface, keeping source timestamps and the 33-point pose source as fallback. Rendering uses the SMPL-X neutral body with cricket clothing and protective equipment as approved assets. No change to existing biomechanical calculations.

## Labelling
Always "estimated reconstruction", never "motion capture". Development-only until the pilot report and an owner review.
