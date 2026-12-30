# Phase 10D status (RC2)

**Status: licence conditions partly recorded; footage prerequisites still open. No ShiftUp footage has been processed. Nothing was run, uploaded or modified.**

## Verified on the owner's iMac (read-only, folder access granted for this session only)

- `~/Code/GVHMR` exists with `LICENSE`, `inputs/checkpoints/{gvhmr,body_models,yolo,vitpose,hmr2,dpvo}`, `mac_shim`, and an existing `outputs/demo/tennis` run (a prior owner demo, not ShiftUp footage).
- `inputs/checkpoints/body_models/smpl` holds SMPL neutral, male and female `.pkl` files; `smplx` holds `SMPLX_NEUTRAL.npz`; `yolo/yolov8x.pt` and `gvhmr/gvhmr_siga24_release.ckpt` are present. Presence only: file hashes and licence documents for these were not read.

## GVHMR licence conditions recorded from `LICENSE` (Project Registration License v1.0, ZJU3DV, 2026)

| Condition | Text found |
| --- | --- |
| Free use | Code, documentation and weights usable free of charge and royalties |
| Third-party materials | Governed by their own licences; the user must obtain SMPL and SMPL-X licences |
| Project Use | Any organisation or commercial project requires registration before work begins, at every stage including testing, regardless of revenue |
| Commercial eligibility | Same terms where the feature's primary purpose is human health, physical activity or quality of life; sports training and injury prevention are named examples. General-purpose motion capture services and entertainment animation are not licensed |
| Registration | Online form; a complete submission authorises eligible use; one registration per materially distinct project; versions and deployments within a project need no new registration |
| Redistribution | Copyright notice and licence must accompany copies; recipients register their own projects; end users of a registered application need not register |
| Patents, marks | No patent licence; names and marks only to identify origin |
| Validation | The user is responsible for validating the software for the intended use |

Owner-stated and not verifiable from the workspace: GVHMR registration complete; Ultralytics Enterprise Licence held; SMPL and SMPL-X commercial licences held. I have not seen those licence documents or registration confirmation. The GVHMR licence requires the feature's **primary purpose** to be health, activity or sports training; ShiftUp performance analysis plausibly qualifies, but that reading is the owner's to confirm and is not legal advice.

## Still needed before any footage is processed

1. SMPL and SMPL-X licence text or a written summary covering: commercial processing, output storage and display, redistribution of derived data, and any restriction on use of outputs in a hosted product.
2. Ultralytics Enterprise Licence terms for the detection step.
3. Twelve consented adult clips (six batting, six bowling), each with a consent record that covers this use. No clip set has been nominated, and I will not select footage myself.

Until both exist the workstream stays stopped, which is the precise blocker. Unchanged: 33-point pose remains the active replay source; production GVHMR wrapper inactive; no GPU provisioning; no model or output leaves the owner's machine; no finger, bat, ball or release data invented; image-space alignment is not validated 3D accuracy.
