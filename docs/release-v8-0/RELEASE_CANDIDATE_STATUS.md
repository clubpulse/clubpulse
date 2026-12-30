# SHIFTUP V8.0 release candidate: status (29 December 2026)

Branch work is on a feature branch from `release/shiftup-v8-0-rc`. Not merged to main. Nothing deployed, migrated or published. No OTA.

## Contents
Public website (V7.1 and V7.2), V8 web application redesign across Home, Analysis, Net Lab, 3D replay, Coach AI, Academy, Wellness, Community, Coach, Parent and Club Admin workspaces, Scores and Rewards, and the secondary account screens. Native Expo source follows the same ivory, carbon and forest contract.

## Acceptance (honest, not a 10)
This candidate is not scored 10. The visual system is applied across brief sections 10 to 16 on web previews, and native source was typechecked. Device, signed-in and cross-browser proof is still missing.

| Dimension | Score | Note |
|---|---|---|
| Player Home, Analysis, Net Lab, 3D replay, Coach AI | 8 | Web previews inspected. Real footage playback not verified. |
| Academy | 8 | Home, lesson, IQ inspected on ivory. |
| Wellness | 8 | Overview and routine inspected. |
| Community | 8 | Feed, chat and junior hold inspected. |
| Coach, Parent, Club Admin | 8 | Distinct home compositions inspected. |
| Scores and Rewards | 8 | Forest wallet, 100 Scores = GBP 1, paper offers, gift cards, kit discounts and unlock sheet. |
| Profile, CV, Settings, Inbox, onboarding, consent | 8 | Preview fixtures inspected. Guardian confirmation preview shows the invalid-link state because no token is present. |
| Native Expo | 6 | Source updated and `tsc` clean. No simulator or device run. |
| Accessibility and browsers | 5 | Chromium headless only. |
| Data and safeguarding | 5 | Synthetic fixtures only. No signed-in role walkthrough. |

## Outstanding defects and limits
- Native Expo was not built or opened on a simulator or device.
- Real Postgres suites cannot run in this workspace (`sudo: unknown user postgres`).
- Safari, Firefox, physical devices and screen readers were not tested.
- Authenticated role-based testing against real or seeded non-production data was not done.
- Analysis and 3D replay were not verified with real footage in this pass.
- Some remaining authenticated routes still use the shared ivory layer rather than a unique composition.
- Public product captures remain the older V7.1 set.
- GVHMR/SMPL-X reconstruction stays disabled. No GPU infrastructure was provisioned.
- Guardian confirmation without a valid token correctly shows that the link is not valid. A successful confirmation was not exercised.

## Verified on this work
See `VERIFICATION_LOG.md`.
