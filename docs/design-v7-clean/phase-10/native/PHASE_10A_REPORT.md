# Phase 10A report: native architecture, design system and player app

## Commits
- 26269adf and follow-up: native architecture inventory (and correction to the notification-tap note).
- aea240a1: shared chrome, WebView seam, tab bar, touch targets.
- d8b1ca62: auth presentation, replay panel, player cards.
(Parent commit af08a314 supplied the additive tokens.)

## Verification
- `cd expo && npx tsc --noEmit`: clean after every batch.
- `npm run lint:emoji`: no emoji in 1980 files.
- Jest was not run in this stream (parent runs it once). String-asserting web tests that read `expo/` files were checked by search; every asserted string in files I changed was left intact.

## Not done, and why
- No simulator or emulator evidence: none exists in this workspace. No before and after native screenshots from this stream. Any preview built later must be labelled react-native-web, not native.
- No physical-device, screen-reader or Dynamic Type testing. No accessibility claim is made beyond targets and roles added.
- No Inter font: needs a new dependency; owner decision.
- No conversion of WebView screens, no new native capability, no change to permissions, flags, auth, payments, AI or algorithms.
- Native 3D replay stays the existing flat 33-point stick figure. Grab3D and GVHMR are not used natively.

## Functional concerns found (presentation was kept separate)
1. Notification response handler commented out (taps do not navigate).
2. `WalletCard` and `launch-scores` copy state 100 Scores = £1 (commercial register).
3. `eas.json` Community flag vs RELEASE.md and PARITY.md.
4. Hero and CountUp appear unused (dead code, left in place).
5. Alerts used for errors on auth screens (browser-style dialogs equivalent on native); left as is to keep handlers.

## Owner decisions
Inter dependency; Community flag in `eas.json`; version string reconciliation.
