# Phase 10 report: native iOS and Android applications

Branch `design/shiftup-v7-clean`, continued from `97777eb5`. Nothing merged, deployed or published. No Phase 11 work. No direct GVHMR reconstruction. No expenditure.

## Headline finding
The five launch tabs (Home, Analysis, Community, Wellness, Academy) are website pages in a WebView under native chrome. The Phase 07 to 09 web restyle therefore already applies inside them. Native work covered the chrome, auth, Profile, Scores, and the native secondary, coach, parent and club screens.

## Deliverables
| # | Deliverable | Location |
| --- | --- | --- |
| 1 | Implementation commits | `git log 97777eb5..HEAD` (native: `af08a314`, `26269adf` to `533e32d4`, `cd4a42fd`, `1c0213f9`, `3127a884`, `e8a34dd7` to `967cb9ee`, `04dae308`; web closure: `267023ee` to `64830adb`) |
| 2 | Native architecture inventory | `native/NATIVE_ARCHITECTURE_INVENTORY.md` |
| 3 | Native design-system changelog | `native/NATIVE_DESIGN_SYSTEM_CHANGELOG.md` |
| 4 | Player application changelog | `native/PLAYER_APPLICATION_CHANGELOG.md`, `native/PHASE_10A2_REPORT.md`, `native/PHASE_10A3_REPORT.md` |
| 5 | Coach workspace changelog | `workspaces/COACH_WORKSPACE_CHANGELOG.md` |
| 6 | Parent workspace changelog | `workspaces/PARENT_WORKSPACE_CHANGELOG.md` |
| 7 | Club workspace changelog | `workspaces/CLUB_WORKSPACE_CHANGELOG.md` |
| 8 | Native navigation and WebView review | `native/NATIVE_NAVIGATION_AND_WEBVIEW_REVIEW.md` |
| 9 | Remaining Phase 09 closure report | `web-closure/PHASE_10C_REPORT.md` |
| 10 | Commercial release-blocker register | `COMMERCIAL_RELEASE_BLOCKER_REGISTER.md` |
| 11 | Functional concern register | `FUNCTIONAL_CONCERN_REGISTER.md` |
| 12 | Before and after screenshots | `native-evidence/{before,after}/` (RN-web preview, not native); `web-closure/{before,after}/` (web, six widths) |
| 13 | Interaction recordings | `native-evidence/recordings/` (RN-web, 3); `web-closure/recordings/` (web, 4) |
| 14 | Native platform verification | `NATIVE_PLATFORM_VERIFICATION.md` |
| 15 | Complete regression results | below, plus `PHASE_09_FINAL_REGRESSION.md` |
| 16 | Feature-preservation confirmation | below |
| 17 | Outstanding release limitations | below |

## Final regression (this HEAD)
- Web `tsc --noEmit`: clean. Native `cd expo && tsc --noEmit`: clean.
- `eslint --quiet src`: clean. `lint:emoji`: clean (1,998 files). `lint:stack`: clean (2,223 files).
- Full Jest: 252 suites passed, 2 skipped; 2,782 tests passed, 2 skipped, 2,784 total; no failures.
- One earlier run in this phase failed `expo-dob-entry.test.ts`: it asserted the old spinner on the Profile loading state. The loading state is now the shared `StateNotice`. I changed that one visual expectation only; the data, error and refocus assertions are unchanged.
- `git diff --stat db66339c HEAD -- src/components/v6`: empty. Homepage animation files unchanged.
- No model files or checkpoints tracked.
- No native unit tests exist; none run. No simulator, emulator, device, Firefox, WebKit, screen reader or authenticated run.

## Feature preservation
Reviewed by diff across all native files since `af08a314` (see `native/PHASE_10A3_REPORT.md`) and the workspace and web closure reports: no change to fetch paths, route targets, methods, permissions, feature flags, junior eligibility, WebView security configuration, prices, fees, conversion or entitlements. Functional changes are limited to: Junior page pull-to-refresh now also works in the error state; Android tab bar hides while the keyboard is open; a club quick-action guard moved from `disabled` to an equivalent `onPress` guard; small accessibility fixes. Native defect found by preview and fixed: club quick-action label colour (`04dae308`).

## Outstanding release limitations
1. No iOS or Android rendering has been seen. Owner-run simulator or device pass needed.
2. Inter is not bundled in the app (only Barlow Condensed); adding it needs a new dependency, which is an owner decision.
3. `eas.json` sets Community on while `RELEASE.md` and `PARITY.md` say it stays off; `app.json` is 1.1.0, `RELEASE.md` says 1.0.0.
4. Notification taps do not navigate (handler commented out).
5. Commercial blockers (register): 500 Scores = £1 versus 100 per £1 in `WalletCard` and constants, gift-card and charity fallbacks, Scores packs versus "never sold", cash-out margin disclosure, junior Wellness enforcement. None were changed.
6. Functional concerns (register): silent club form failures, failed date-of-birth confirmation shown as success, browser confirm dialogs, unused components, hydration warnings, and the items recorded by Stream B.
7. Production feature-flag state is unverified; repo defaults must not be assumed to match production.
8. SMPL and SMPL-X grant is held by owner statement; conditions are unrecorded. GVHMR remains inactive.
9. Not covered natively: onboarding, academy, lesson, knowledge, warm-up and parked screens, reduced-motion checks; `radius.lg/xl` remain 12.
10. Web closure gaps: kit discounts page not captured (server page behind sign-in), redeem and unlock error states, JoinManager, no before recordings.
11. No production-readiness, accessibility or visual-approval claim is made.
