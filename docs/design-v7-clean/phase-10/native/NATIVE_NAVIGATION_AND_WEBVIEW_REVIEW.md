# Native navigation and WebView review (Phase 10A)

Evidence: source reading and `tsc`. No simulator, emulator or device was available.

## Navigation
Destinations, tab order, role visibility (`tabsFor`), junior eligibility, badges, deep-link scheme (`clubpulse`) and permissions are unchanged. Presentation changes: tab bar respects landscape left and right insets; hidden on Android while the keyboard is open; pressed feedback; segment pills and back targets meet 44 points. The bar remains in the layout flow (not overlaid), so content is not obscured; this is by construction, not observed.

## WebView consistency
- Seam fixed: WebView surface colour now matches the app background.
- Loading and error covers already used the app background; retry target enlarged.
- Security configuration was not touched: origin allow-list, `IN_APP_PATHS`, sign-in detection, retry guard, app-session POST hand-off, `originWhitelist` on the Turnstile inline page. Nothing was weakened and no dev-only bypass was added.

## Discrepancies (documented, not resolved)
See section 14 of the inventory. In short: hub icons are empty natively (intentional); `eas.json` sets `EXPO_PUBLIC_COMMUNITY_ENABLED` true while `RELEASE.md` and `PARITY.md` say Community stays off (owner decision, production flag verification outstanding); `app.json` version 1.1.0 vs `RELEASE.md` 1.0.0; Coach Students tab is native while the web equivalent is `/form-guide`; no notification preferences screen on either side.
