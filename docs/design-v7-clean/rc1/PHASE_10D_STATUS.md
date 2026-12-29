# Phase 10D status (RC1)

**Status: approved in principle; stopped before processing. No ShiftUp footage has been processed and nothing has been run.**

The owner's condition is explicit: record and verify the licence conditions, and obtain appropriate footage consent, before processing. Neither is available to me:

| Required before processing | Status |
| --- | --- |
| Licence conditions recorded and verified: commercial processing, permitted footage, junior footage, local processing, output storage, output display, hosting, client-side redistribution, sub-licensing, termination | **Not recorded.** The SMPL, SMPL-X, GVHMR and Ultralytics documents have not been supplied to the workspace; the owner states the grants are held. |
| Footage consent for the 12-clip pilot (who is in each clip, written consent covering this use, parental consent for any junior) | **Not provided.** No consented clip set has been identified. |

Precise blockers: (1) the owner supplies the licence text or a written summary covering the ten items above; (2) the owner nominates the 12 clips with a consent record per clip (adults, or juniors with written parental consent covering this use). The checklist and the ten-step plan are in `../phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`; that plan already specifies validating output before deserialisation (`weights_only` loading or an isolated converter), conversion to the `MotionClip` contract, a development-only adapter that fails closed, image-space alignment recorded separately from 3D plausibility, and comparison with the 33-point replay.

Unchanged: the 33-point pose remains the active production replay source; the production GVHMR wrapper stays inactive; no GPU provisioning; no restricted model or output leaves the owner's machine; no finger, bat, ball or release data is invented. See also the production configuration report: `NETLAB_GVHMR_ENABLED` exists in the production environment with an unreadable value, so it remains unverified.
