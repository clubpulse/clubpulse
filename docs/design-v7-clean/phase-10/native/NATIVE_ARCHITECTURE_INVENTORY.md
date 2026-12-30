# Native architecture inventory (Phase 10, stream A)

Read-only inventory of the Expo / React Native application in `expo/` at commit `af08a314`, written before any Phase 10 native change.
Stack: Expo SDK 57, React Native 0.86.3, React 19.2.3, expo-router 57 (file-based), `newArchEnabled: true`, runtime policy `appVersion`, app version `1.1.0` (`app.json`), bundle id `com.clubpulse.app`, URL scheme `clubpulse`. Dark UI only (`userInterfaceStyle: dark`), background `#0A1024`.

Nothing here was run on a device. This environment is Linux with no Xcode, Android SDK or emulator, so the inventory comes from reading source and configuration, not from running the app.

## 1. The shape of the app: a native shell around website pages

Most of what a person sees in the five launch tabs is the website, shown inside a WebView, signed in as the same person. The native code supplies the chrome (top bar, tab bar, segment pills, loading, error and retry states), the sign-in screens, Profile, and a set of secondary screens that are written natively.

| Tab (player) | Native file | What it renders |
| --- | --- | --- |
| Home | `app/(tabs)/index.tsx` | `TopBar` + `WebScreen` at `/dashboard?as=<role>&app=home` |
| Analysis | `app/(tabs)/technique.tsx` | `HubScreen tab="analysis"` (website pages in a WebView, segments Clip, Net Lab, History) |
| Community | `app/(tabs)/community.tsx` | `HubScreen tab="community"` |
| Wellness | `app/(tabs)/wellness/index.tsx` | `HubScreen tab="wellness"` (plus `overview`, `skills`, `routine`, `recovery`, `fitness`, `support`, each a `WebScreen`) |
| Academy | `app/(tabs)/learn/*` | `HubScreen tab="academy"`; `learn/web.tsx` is a plain `WebScreen` |

Consequence for Phase 10: the Phase 07 to 09 web restyling already applies inside these WebViews. The native presentation surface is the shell, the auth screens, Profile and the native secondary screens listed in section 3.

## 2. WebView screens

Five files import `react-native-webview`.

| File | Loads | Restrictions in code |
| --- | --- | --- |
| `app/web.tsx` (`WebScreen`) | `POST ${EXPO_PUBLIC_API_URL}/auth/app-session` with the short-lived access token and a `next` path, then the site page | `onShouldStartLoadWithRequest=allow`: only URLs under the app's own base (www-insensitive) and only paths in `IN_APP_PATHS`; other origins open in the phone browser via `Linking`; `/profile`, `/dashboard` (unless `app=home`) and `/companion` redirect to native routes; `about:` and `blob:` allowed. `setSupportMultipleWindows={false}`. |
| `app/xi.tsx` | The XI fantasy site (`xi:open` message from a web page, validated by `parseXiOpen`) | `allow` handler; `parseXiOpen` accepts only `https://www.the-xi.app` URLs (tested). |
| `components/Turnstile.tsx` | Inline HTML with the Cloudflare Turnstile widget, `baseUrl` from `turnstileBaseUrl()` | `originWhitelist={['*']}` (inline HTML only); posts the token back by message. |
| `components/TechniqueFrame.tsx` | The website's technique page (a source object) | `allow` handler, inline media playback. |
| `components/net-lab/ReplaySheet.tsx` | The website's replay page for one Net Lab delivery | `allow` handler, inline media playback. |

Hand-off details for `WebScreen`:

- `buildAppSessionSource` (`lib/appSession.ts`) renews the token when it has under 90 seconds left, then builds a form POST. Only our own server receives the token.
- If the WebView lands on `/auth/sign-in` while the phone is still signed in, `resync` repeats the hand-off once per mount (`createRetryGuard`), and again when the app returns to the foreground.
- Android: if `camera=1`, it asks for the CAMERA permission (non-blocking). iOS: `mediaCapturePermissionGrantType="grant"`.
- Steps bridge: the Wellness Overview page receives the phone's step count by injected JavaScript (`stepsStateScript`) and can ask for a sync (`steps:sync`).
- Error states: missing `EXPO_PUBLIC_API_URL`, `onError`, HTTP 500 and above, each with a "Try again" button that restarts the hand-off.
- Visual seam found: the WebView surface is `#0B0B0B` while the app background is `#0A1024` (addressed in Phase 10A, see the review document).
- `webviewDebugging`, `originWhitelist` overrides and CSP bypass flags are not set for `WebScreen`. There is no development-only CSP bypass in the native code.

## 3. Native screens

Group, file and data source. "api" = `lib/api.ts` with the Supabase bearer token; "supabase" = direct client.

**Auth and onboarding (stream A):** `auth/sign-in`, `auth/sign-up` (date of birth, guardian email for under-18s, Turnstile), `auth/forgot-password`, `reset-password`, `onboarding` and `onboarding-edit` (both `WebScreen` at `/onboarding`), `role/[role]`, `components/DobEntry`, `components/LockedScreen`.

**Player and shared (stream A):** `(tabs)/profile`, `(tabs)/wallet`, `(tabs)/marketplace`, `(tabs)/messages`, `(tabs)/games`, `(tabs)/companion`, `analyse`, `my-progress`, `clear-fix`, `replay`, `quiz`, `checkin`, `launch-scores`, `rewards`, `badges`, `development`, `sporting-soul`, `ask-coach`, `coach-chat`, academy (`academy`, `academy-plan`, `academy-progress`, `academy-pathways`, `academy-pathway`, `academy-certificate`, `academy-junior`, `academy-coach`, `lesson/[id]`, `knowledge/[game]`), warm-up and wellness (`warmup/*`), community (`community/feed`, `partnerships`, `nearby`, `connections`, `club-page`, `clubs-nearby`, `shortages`, `sessions`, `notifications`, `points`, `profile`, `find-coach`, `chat/[id]`), games and parked features (`scores-games`, `scratch-cards`, `scratch-card/[type]`, `scratch-rules`, `store`, `deals`, `odds`, `auction-room`, `xi`, `net-challenges`).

**Coach, parent, club (stream B):** `(tabs)/students`, `clips`, `sessions`, `coaching`, `coaches`, `children`, `progress`, `safety`, `club`, `welfare`, `shifts`; `my-students`, `player-progress`, `player-report`, `coach/[id]`, `junior/[id]`, `register-child`, `parent-controls`, `report-concern`, `safeguarding`, `safeguarding-queue`, `post-shift`, `season-manager`, `qualifications`, `community/approvals`.

Of those, `(tabs)/children` embeds a `WebScreen` for the calendar, and several role screens open `/web` for website tools.

## 4. Navigation

- Root `Stack` in `app/_layout.tsx`. Every screen opened from a tab gets `AppHeader` with a back button and edge-swipe back.
- `AuthGate`: signed-out users go to `/auth/sign-in`; signed-in users leave the auth group; `reset-password` is exempt on both sides. Push registration and background steps sync start once there is a session.
- Lock overlay: `useLock` (`GET /api/account/lock`) renders `LockedScreen` over everything except Profile. Always "not locked" while the server flag is off.
- Tabs in `app/(tabs)/_layout.tsx`: a custom `RoleTabBar` (not the default bar) reads `tabsFor(role, { junior })` from `lib/roleTabs.ts`. Tab files that are not on the current role's bar are hidden with `href: null`. Badges: parent My Juniors and Safety show pending consent counts; admin Welfare shows the approval queue; Community shows the pending count for non-parents. Role changes navigate away from a tab the new role lacks. Coaches and parents are redirected to their first tab. New accounts are sent to `/onboarding` when `GET /api/onboarding` says `completed: false`.
- Per-role footers (`lib/roleTabs.ts`): Player Home, Analysis, Community, Wellness, Academy (Community and Wellness hidden for juniors). Coach Students, Reviews, Sessions, Messages, Community. Parent My Juniors, Progress, Messages, Community, Safety. Admin Home, Members, Coaches, Welfare, Community.
- Hub segments and web paths (`lib/hubs.ts`), the website menu mirror (`lib/menu.ts`), role pages (`lib/rolePages.ts`), roles (`lib/roles.ts`, `hooks/useRoles`, `hooks/useViewRole`; "View as" under Profile).
- Wide screens: `components/Wide` centres pages in a column (tabs centre themselves; `web` stays full width).

## 5. Authentication

Supabase JS client (`lib/supabase.ts`) with AsyncStorage persistence, `hooks/useAuth.ts` (`signIn`, `signUp` with date of birth, phone and optional guardian email, `signOut`). Turnstile captcha token passed through `withCaptchaToken` when `EXPO_PUBLIC_TURNSTILE_SITE_KEY` is set at build time. Password reset by emailed link handled by `reset-password`. No third-party sign-in providers.

## 6. Deep links

Scheme `clubpulse://` from `app.json`; expo-router maps URL paths to the files in `app/`. There is no custom `linking` configuration and no universal-link or associated-domain entry in `app.json`. Notification taps do not navigate: the response listener in `hooks/usePushNotifications.ts` is registered but its handler body is commented out (`_response` unused).

## 7. Permissions (as declared and as requested)

| Permission | Declared in | Requested in code |
| --- | --- | --- |
| Camera | iOS `NSCameraUsageDescription`, Android `CAMERA`, `expo-image-picker` plugin | `components/net-lab/NetLab.tsx` (`ImagePicker.requestCameraPermissionsAsync`), `WebScreen` on Android when a page needs the camera |
| Microphone | iOS `NSMicrophoneUsageDescription`, `expo-image-picker` plugin | by the picker when recording with sound |
| Photo library | `expo-image-picker` `photosPermission` | `NetLab` (`requestMediaLibraryPermissionsAsync`) |
| Motion / activity | iOS `NSMotionUsageDescription`, Android `ACTIVITY_RECOGNITION`, `expo-sensors` plugin | `lib/health.ts` (`Pedometer.requestPermissionsAsync`) |
| Apple Health (read steps) | `@kingstinct/react-native-healthkit` plugin strings, `background: false` | `lib/health.ts` (`requestAuthorization`) |
| Health Connect (read steps, background read) | Android `READ_STEPS`, `READ_HEALTH_DATA_IN_BACKGROUND` | `lib/health.ts` (`requestPermission`) |
| Notifications | `expo-notifications` plugin | `hooks/usePushNotifications.ts`, only after the first steps sync has been answered, and only on a physical device |

Stream A does not change any permission string, permission request or order of prompts.

## 8. Camera, media and upload flows

- Net Lab (`components/net-lab/NetLab.tsx`): picks or films one delivery (video, 20 s limit), consent sheet first (`UploadConsentSheet`, `lib/uploadConsent.ts`), upload and result via the API, replay in `ReplaySheet` (WebView), diagrams in `Diagrams.tsx`, lower-third in `LowerThird.tsx`.
- Analyse: `app/analyse.tsx` hosts the Net Lab component; full video analysis and recording happen on the website in a WebView with camera access (`camera=1`).
- `TechniqueFrame` shows a technique result page for a clip.
- Native "3D replay" (`app/replay.tsx`, `lib/replay3d.ts`): reads `GET /api/home/replay`, projects the stored 33-point keypoints, draws a flat stick figure over a drawn ground, rotate by drag, play at 160 ms per frame. It is not a mesh. No Grab3D asset, GVHMR path or SMPL data exists in the native app.

## 9. Notifications

`expo-notifications`, foreground handler shows alert, sound, badge, banner and list. Expo push token stored in Supabase via `usePushNotifications`. In-app list: `community/notifications`. No notification preferences screen exists in the native app.

## 10. Health and steps

`lib/health.ts` reads steps from Apple Health (HealthKit), Health Connect, or the pedometer, in that order of preference; `lib/stepsSync.ts` posts the day's count to the server; `lib/backgroundSync.ts` registers an `expo-background-task` while signed in; `hooks/useSteps.ts` and `lib/stepsBridge.ts` supply the Wellness Overview page. The app only reads steps; it writes nothing to Health.

## 11. Payments and purchase interfaces

- `lib/iap.ts` defines the IAP catalogue, scratch-card engine and pricing constants. Purchases are parked: `STORE_ENABLED`, `PAID_SCRATCH_CARDS_ENABLED`, `RAFFLES_ENABLED` are off by default and the code comments say the buy buttons do nothing yet. No payment SDK (StoreKit, Play Billing, Stripe) is installed in `expo/package.json`.
- Rewards and offers: `app/rewards.tsx`, `components/OfferCard.tsx`, `OfferUnlockSheet.tsx`, `lib/rewardsV1.ts` (Scores-based unlocks via the API; the server decides amounts).
- Parked screens: `store`, `scratch-cards`, `scratch-card/[type]`, `deals` (`DEALS_ENABLED`), `auction-room`.

## 12. Feature flags

All are `EXPO_PUBLIC_*`, inlined at build time (`constants/features.ts`): `DEALS_ENABLED`, `STORE_ENABLED`, `PAID_SCRATCH_CARDS_ENABLED`, `RAFFLES_ENABLED`, `COMMUNITY_ENABLED`, `VOLUNTEERS_ENABLED`, `CLUB_TAB_ENABLED`, `FIXTURES_ENABLED`, `HOME_EXTRAS_ENABLED`, `TAB_EXTRAS_ENABLED`, `RUN_CHASE_ENABLED`, `COACH_CHAT_ENABLED`, plus `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`, `EXPO_PUBLIC_TURNSTILE_SITE_KEY`, `EXPO_PUBLIC_API_URL`, Supabase URL and anon key. The app has no copy of the server's `UNDER_18_LOCK_ENABLED` or `LAUNCH_SCORES_ENABLED` and must not get one. Phase 10 changes none of them.

## 13. Typography and tokens (before Phase 10)

`constants/theme.ts`: navy `#0A1024`, surface `#121A36`/`#182349`, lime `#C6FF1A`, status colours, radii 6/8/12, `statNum` (Barlow Condensed ExtraBold, tabular numerals). Loaded fonts: Barlow Condensed 600, 700, 800. Body text uses the platform system font: Inter is not loaded and `@expo-google-fonts/inter` is not a dependency. Adding it needs an owner decision (new dependency, native font embedding at build time or runtime download).

## 14. Native vs web navigation discrepancies (listed, not fixed)

| # | Area | Native | Web | Note |
| --- | --- | --- | --- | --- |
| 1 | Hub icons | `lib/hubs.ts` icon is `''` for every tab; native tab icons come from `lib/roleTabs.ts` Ionicons | `src/lib/nav/hubs.ts` carries icon names (house-building, direct-hit, handshake, and so on) | Intentional split; `expo.hubs-parity` tests keys, segments and paths, not icons |
| 2 | Tab titles | `roleTabs` titles equal `hubs` labels for every role | same | No discrepancy found |
| 3 | Coach "Students" tab | Opens the native Students screen (`(tabs)/students`), which maps to hubs key `students` (web path `/form-guide`) | Web path `/form-guide` | The native screen and the web page are not the same surface |
| 4 | Community tab | Behind `EXPO_PUBLIC_COMMUNITY_ENABLED`; `eas.json` sets it to `true` in all three profiles | Server flag `COMMUNITY_ENABLED` | `expo/RELEASE.md` and `PARITY.md` say "No Expo flag is on in `eas.json`; Community stays off". `eas.json` contradicts them. Not changed. Flag state is an owner decision. |
| 5 | Version label | `app.json` version `1.1.0` | `RELEASE.md` says "Version stays 1.0.0" | Documentation out of date |
| 6 | Parked tabs | `CLUB_TAB_ENABLED`, `FIXTURES_ENABLED` off | `NEXT_PUBLIC_CLUB_TAB_ENABLED`, `NEXT_PUBLIC_FIXTURES_ENABLED` off | In step |
| 7 | Hidden tab files | `HIDDEN` list in `(tabs)/_layout.tsx`: `coaching, shifts, games, profile, wallet, marketplace, companion` | Web has matching routes reachable from menus | In step by design |
| 8 | Notification preferences | none | none | Neither side has the screen |
| 9 | Hub segments | Defined in `lib/hubs.ts`, with a parity test against `src/lib/nav/hubs.ts` | same file mirrored | In step |

## 15. Existing checks

Web Jest tests read many native files as text (for example `expo.hubs-parity`, `expo.app-session`, `expo.home-parity`, `expo.net-lab`, `expo.replay3d`, `broadcast-skin`). Phase 10 edits keep the strings those tests assert. Native `tsc --noEmit` is clean at `af08a314`. There is no native unit test runner in `expo/package.json` (the only script besides `start`, `ios`, `android` is `typecheck`).
