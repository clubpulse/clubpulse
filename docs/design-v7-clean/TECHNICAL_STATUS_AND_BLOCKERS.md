# 3D reconstruction: technical status and blocker register

As of 28 December 2026, updated for Phase 09 (owner status update, later than and superseding all earlier GVHMR, SMPL and SMPL-X installation assumptions). Branch `design/shiftup-v7-clean`. Not merged, not deployed.

## Status

| Area | State | Source |
| --- | --- | --- |
| GVHMR | Installed and working locally on the owner's Apple Silicon iMac (`~/Code/GVHMR`), patched for CPU inference. All weights, SMPL and SMPL-X files present locally. Tested on the 312-frame tennis sample only. Cricket not tested. About 1.3 s per frame on CPU. About 7 px image-space deviation on a player about 405 px tall (image-space alignment, not validated 3D accuracy) | Owner; not verifiable from this workspace |
| Replay viewer | Fully operational on the existing 33-point pose. Realistic rigged figure by default where supported, lightweight primitive fallback kept | This repository |
| Motion-source abstraction | Implemented: `src/lib/replay/motion-source.ts`. Only the 33-point adapter is active. No user-facing selector | This repository |
| Direct reconstruction | Not built, not deployed, not live. Existing server-side wrapper is off by default | This repository |
| Restricted files | None in the repository, any commit on this branch, any evidence archive or any deployable bundle | Checked |

## Blocker register

| # | Blocker | Type | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Formal SMPL / SMPL-X commercial licence grant | External | Owner | Held for both SMPL and SMPL-X (owner statement, 28 December 2026, re-confirmed 23:16). Supersedes the earlier "pending" entry. The grant document is not in the workspace |
| 2 | Production GPU infrastructure | External | Owner decision | Not provisioned; options costed in `GPU_HOSTING_AND_COST_PLAN.md`; needs a spend decision |
| 3 | Record deployment, generated-output, model-distribution and client-side redistribution conditions of the grant | Legal | Owner | Open: conditions not yet recorded |
| 4 | Cricket-specific validation | Engineering | Claude / owner | Protocol written; Phase 10D plan prepared (`phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`); awaiting explicit owner approval; needs #3 |
| 5 | Output conversion `hmr4d_results.pt` to the playback contract | Engineering | Claude | Designed; in the Phase 10D plan; awaiting explicit owner approval |
| 6 | Production integration, privacy review, DPIA, junior safeguards | Engineering / governance | Owner / Claude | After #1, #2, #4 |
| 7 | Production feature-flag verification: confirm `NETLAB_GVHMR_ENABLED` and `NETLAB_GVHMR_USER_IDS` are unset in production | Verification | Owner | **Outstanding until independently confirmed.** Cannot be checked from this workspace; the existing wrapper is not activated |
| 9 | Replace `weights_only=False` in the existing wrapper and validate worker outputs before deserialisation | Engineering | Claude | Designed in the integration plan; deferred, wrapper stays inactive |
| 8 | Production use of the AI-assisted Grab3D model | Approval | Owner | Approved for development and prototyping only |

Removed from blockers: GVHMR installation, checkpoint acquisition, model acquisition, GPU for local testing (CPU works). Do not request installation or model files again.

## Interdependence

The Phase 08C UI work does not depend on any of the above and is not delayed by it.


Update (28 December 2026, 23:16): owner re-confirms GVHMR registration complete, Ultralytics Enterprise Licence held, SMPL and SMPL-X formal commercial licences held; GVHMR works on the owner's iMac at `~/Code/GVHMR` with CPU inference about 1.3 seconds per frame. The grant conditions are still not recorded here (the documents have not been supplied); the checklist is in `phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`, Step 1. Phase 10D is prepared and awaiting explicit owner approval. Restrictions on footage processing, wrapper activation, GPU provisioning, spend, merge and deploy are unchanged.
