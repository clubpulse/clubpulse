# Player application changelog (Phase 10A)

Most player destinations (Home, Analysis, Academy, Wellness, Scores, Community, Coach AI, CV) are website pages inside the WebView and were already restyled by Phases 01 to 09. They are not rebuilt natively. This phase changes the native chrome and the native-only player screens.

| Area | File | Change |
|---|---|---|
| Sign in, sign up, forgot and reset password | `app/auth/*`, `app/reset-password.tsx` | Inputs and buttons at least 52 points high; disabled state shows 55 percent opacity (previously no visible change); text links get 12 points vertical padding; error line height. Handlers, validation, age and phone checks, consent and CAPTCHA unchanged. |
| Locked account and date of birth | `LockedScreen.tsx`, `DobEntry.tsx` | Buttons and inputs 48 points high. Strings, endpoints and guardian-email rules unchanged. |
| 3D replay (native) | `app/replay.tsx` | Flat Graphite panel with hairline replaces the bright sky tile; figure drawn in lime with ivory head; grass in Forest-leaning green; buttons 48 points, 8 point radius; tabular frame counter; error line announced as an alert. The source (33 keypoints from `/api` replay endpoint), 160 ms frame timing and drag-to-rotate are unchanged. This is not Grab3D and not GVHMR. No movement is invented. |
| Wallet card, streak card | `WalletCard.tsx`, `StreakCard.tsx` | Tabular numerals; streak shield button 48 points with button role. |
| WebView loading and error | `app/web.tsx` | WebView surface changed from #0B0B0B to the app background so no seam shows during load or over-scroll; retry button 44 points. Allow-list, in-app paths, hand-off, retry guard and CSP untouched. |

## Observations (not changed)
- `WalletCard` shows "100 Scores = £1" copy. The documented rate and the web differ; this is logged for the commercial register (Stream C), not edited here.
- The notification response listener is registered but its handler is commented out; taps do not navigate. Logged as a functional concern.
