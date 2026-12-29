# Verification log: release candidate `5d92d6e9` (29 December 2026)

CONFIRMED (run on this exact commit, local, cloud workspace):
- Web `tsc --noEmit`: clean.
- ESLint (`src`, errors only): clean after fixing one react-hooks error in the replay viewer (introduced earlier on the V8 branch, fixed and carried to V8).
- Emoji lint: clean.
- Full Jest: 268 suites passed, 2 skipped; 2954 tests passed, 2 skipped. No test changed. Includes real-Postgres suites (local Postgres 16).
- Production build (`next build --webpack`): succeeded, no errors.
- Vercel protected preview for this commit: READY, deployed SHA equals branch head.
- 3D replay, local Chromium on the V8 branch: realistic model renders; arms and bat visible with the new camera; WebGL disabled shows the fallback; lost-then-restored context recovers; lost-and-not-restored shows the fallback after 4 s.
- V7.2 (previous commit set): 10 Back/Forward cycles with no opening overlay and exact scroll and accordion restore, on dev and production builds; production route smoke and fixture-route 404.

NOT RUN / UNTESTED (do not treat as passing):
- Expo `tsc` (the Expo `node_modules` is not installed in this workspace), native builds, device and simulator checks.
- Authenticated role-based testing, adult and junior safeguarding walkthroughs, payment and Scores reconciliation against real or production-like data.
- Safari, Firefox, iOS/Android browsers, screen readers, physical devices.
- The deployed preview has not been opened in a browser by me; nothing was verified on it beyond the READY state and SHA match. Deployed-build repeat of the animation and Back tests: not done.
- Production migrations: not compared with the production database.
- Feature flag values in Vercel: not read.
- 3D replay on a real GPU or phone, and with real footage.

## Tue 2026-12-29 (later): Analysis integration, role workspaces, Scores, Wellness
- Features committed: `68510f07` (Analysis result wiring; Coach/Parent/Club Admin V8) and the Scores and Wellness commit after it.
- On the head before the Scores/Wellness commit: tsc clean, ESLint 0 errors, emoji lint clean, full Jest 275 suites passed (2985 tests, 2 skipped), `next build --webpack` exit 0.
- Chromium preview screenshots at 1440 and 390: no horizontal overflow on role, Scores, Wellness and Community previews.
- Not verified: live video wiring with real footage, Safari/Firefox, devices, authenticated or staging runs, native.

## Composition pass (commits after 5ac5c7a5)
- Web: tsc clean, ESLint 0 errors, emoji lint clean, full Jest 275 suites / 2985 tests passed (2 skipped) before the final CSS-only tweaks, `next build --webpack` exit 0 at final head.
- Native: `npm ci --ignore-scripts` then `npx tsc --noEmit -p .` in `expo/` clean (first time it has run in this workspace). No simulator or device run.
- Screenshots: `docs/release-v8-0/screens/before` (state at 5ac5c7a5, not the original pre-V8 design) and `after`, 160 dev-preview screens each at 1440 (`-d`) and 390 (`-m`), Chromium only, synthetic fixtures. Contact sheets were inspected by eye; widths 320, 768, 1024, 1920 were not captured in this pass.
- Not verified: Safari, Firefox, devices, screen readers, signed-in real data, ivory surfaces (prototype file unavailable).

## Ivory prototype pass (29 December 2026)
- Applied the approved prototype direction: ivory everyday surfaces, navy navigation, forest training panels, carbon analysis.
- Web `tsc --noEmit`: clean. Expo `tsc --noEmit`: clean. `npm run lint:emoji`: clean. `npx eslint src`: 0 errors.
- Jest: `perf.navigation.test.ts` updated for the ivory skeleton and passed. Full Jest in this workspace: 2950 passed, 23 skipped, 14 failed. The 14 failures are the real-Postgres suites, which cannot run here (`sudo: unknown user postgres`). They were not changed.
- Browser: Chromium headless captures of `/dev-preview` fixtures at 1440 and 390 for Home, Analysis, Net Lab, Academy, Wellness, Community, Coach, Parent, Club Admin and Rewards. Synthetic fixtures only. Not signed in against real data.
- Not verified: Safari, Firefox, physical devices, Expo Go/dev client, OTA, production deploy, authenticated role walkthrough, live video playback, 3D figure paint in the analysis result capture (the pose canvas was empty in the headless shot).

## Refinement pass (29 December 2026)
- Contrast: Home tabs, Why?, Coach menu, Analysis ghost button, lime status and score text on ivory, Inbox, Account, Coach AI New chat.
- Coach tools use vector icons. Review rows use a labelled empty-thumbnail treatment because the role list has no clip stills.
- Analysis contact panel shows the real contact still with the pose overlay. If no still exists, it shows a plain empty state. It does not draw a stick figure.
- Player Home lists recent analysed sessions from the same clip records as Progress.
- Home, Academy, Community and role landings use cleared Pexels slots only (P01, P03, P04). P11 was not used.
- Mark sparkline shows only with 3 or more same-kind marks. Analysis comparison bars use the existing same-kind comparison.
- Web `tsc --noEmit`: clean. Expo `tsc --noEmit`: clean. Emoji lint: clean. ESLint on `src`: 0 errors. Targeted Jest for Home, Analysis result and role page: passed.
- Chromium headless: all 161 development-preview screens captured at 1440 and 390. Synthetic fixtures only. Coach review queue stayed on Loading because that preview waits on a capture script.
- Not verified: Safari, Firefox, devices, signed-in real data, live video, real clip thumbnails, Expo device parity beyond the shared web screens.

## Sections 10 to 16 completion pass (29 December 2026)
Finished leftover Rewards, kit, consent and native contrast work, then ran the final checks once.
- Web `npm run typecheck`: clean.
- Expo `npx tsc --noEmit`: clean after fixing a syntax error introduced in `season-manager.tsx`.
- `npm run lint:emoji`: clean (2257 files).
- `npm run lint:stack`: clean (2492 files).
- `npx eslint src`: 0 errors, 134 warnings.
- `npm test`: 270 suites passed, 4 skipped, 3 failed. 2952 tests passed, 23 skipped, 13 failed. The 13 failures are the real-Postgres suites, which cannot run here (`sudo: unknown user postgres`). Academy lesson, XI fantasy and content-width tests were updated to the V8 ivory tokens and 128px mobile clearance, then passed.
- `npm run build` (`next build`): succeeded.
- Chromium headless captures at 1440 and 390 for Academy, Wellness, Community, Coach, Parent, Club Admin, Scores, Rewards, kit discounts, offer sheet, Profile, Cricket CV, Inbox, onboarding, account details and junior consent. Synthetic fixtures only. No horizontal overflow on those captures.
- Not verified: Safari, Firefox, devices, Expo simulator, signed-in real data, live video, successful guardian confirmation with a real token, Postgres RLS suites.
