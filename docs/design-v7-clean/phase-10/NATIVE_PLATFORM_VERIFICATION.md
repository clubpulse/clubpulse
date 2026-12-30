# Native platform verification results (Phase 10)

## Summary
No iOS simulator, Android emulator or physical device was available. The workspace is Linux with no Xcode, `xcrun`, Android SDK, `adb` or emulator, and the connected computer's shell was not used to build native apps. No paid build service was used and no `eas` command was run. Nothing here is native-device evidence and no claim is made about behaviour on iOS or Android hardware.

## What was run
| Check | Result |
| --- | --- |
| `cd expo && npx tsc --noEmit` | Clean at baseline and after every stream, including the final commit. |
| Native unit tests | None exist in `expo/`; none were run. |
| Web `tsc`, ESLint, emoji lint, stack lint, full Jest | See `PHASE_10_REPORT.md` for the final run. |
| Simulator or emulator run | Not possible. Blocker. |
| Physical device | Not available. |

## RN-web preview (the only visual evidence for native screens)
The Expo app was exported for the web with `react-native-web` in a scratch copy outside the repository. Native-only modules were stubbed. A mock server supplied synthetic fixtures; no production data and no credentials were used. Everything is labelled below.

- Evidence type: RN-web, headless Chrome, viewport captures. It is not native rendering. Fonts, safe areas, keyboard behaviour, status bar, haptics, gestures, scroll physics and platform text rendering all differ on a device.
- Widths: 320, 390, 430 and 768 CSS pixels. Roles: signed out, player, coach, parent, club admin. About 140 captures for the baseline (commit `97777eb5`) and 140 for the final build.
- Screens WebView-backed in the real app (Home, Analysis, Community, Wellness and Academy bodies) render only a loading shell here. Their content cannot be captured and is documented as unrenderable. The restyled web pages are covered by the web preview evidence instead.
- Not captured: the marketplace catalogue (fixture too complex), the 3D replay (needs WebView), camera and media upload, notifications, health permissions, payments, Turnstile.
- Overflow check: baseline had two cases (`parent:progress-768`, `player:analysis-webview-shell-320`); the final build has none.
- Console errors: eight identical errors appear in both sets for `coach:qualifications` and `player:development`; they come from fixtures the mock does not provide, not from the app changes.
- Defect found and fixed through this evidence: club quick-action labels rendered black on navy after Stream B's restyle (`04dae308`).

Files: `native-evidence/before/<role>/`, `native-evidence/after/<role>/` (JPEGs and `report.json`), `native-evidence/recordings/` (three short screen recordings of the RN-web preview: sign-in form, player Scores, badges and check-in, parent report-a-concern), `native-evidence/harness/` (scripts to reproduce).

## Not verified
Physical-device behaviour, iOS or Android rendering, VoiceOver or TalkBack, dynamic type, landscape on device, keyboard avoidance on device, deep links, push notifications, WebView hand-off against production, store-build behaviour. These need an owner-run simulator, emulator or device pass.
