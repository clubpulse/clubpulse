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

## Pass 2 (Phase 10A2)

Presentation-only second pass on native secondary screens. No handlers, fetching, permission requests, flags, AI models, prompts, limits or commercial figures were changed.

- Loading, empty and error states moved to the shared `StateNotice` on launch-scores, my-progress, ask-coach, coach-chat and profile (retry wired to the existing loaders).
- Touch targets raised to 44pt (Android 48pt guidance noted): TopBar close, check-in pills, community chips, marketplace tabs, badges and academy-plan chips, clear-fix and coach-chat send buttons, CompanionChat New chat and Send, profile role pills.
- Tabular numerals on Scores, progress, reward-cost, offer-pill and lifetime-earned figures.
- Panels and buttons squared to 8pt radius; offer tiles 16 to 8; pills 999 to 4 where they carry figures.
- Assistant chat bubble uses graphite with a hairline rule.
- Contrast fix: "Analyse a clip" button text on lime changed from white to ink.
- Accessibility semantics added: roles, labels and disabled state on send, new chat, delete account and reward rows; error notes use the alert role.
- Left unchanged on purpose: "100 Scores = £1" copy in WalletCard (recorded in the commercial register), Alert dialogs for sign-out and delete.
- Not covered: messages, games, companion, warmup, lesson, knowledge, quiz, development, analyse and net-lab screens beyond the sheets listed; HomeCards, RoleDashboard, SportingSoulCard, PillarScreen, HubLanding.

## Pass 3 (Phase 10A3)

Presentation only, in `expo/`. Not verified on a physical phone, simulator, Firefox, WebKit or a screen reader.

- Loading, empty and error states now use `StateNotice`: Messages, Sessions, Clips, Juniors, Quick quiz, Development, Net Challenges, `HomeCards`, `RoleDashboard`, `FindAPartner`, `MyPartnerships`. Retry buttons call the existing loaders.
- Games, Daily Scores, Quick quiz, Sporting Soul, `SportingSoulCard`, `DailyThought`, `CompanionChat`, Net Lab cards and Diagrams: 8pt flat panels, rule borders, 44pt minimum targets, button roles and labels, tabular figures.
- `LowerThird`: carbon band, hairline rule, tabular Barlow numerals. Values and the omit-when-no-reading rule are unchanged.
- Development: headline figures in heavy Barlow with tabular numerals.
- Removed the arrow glyph from the "Read my story" button.
