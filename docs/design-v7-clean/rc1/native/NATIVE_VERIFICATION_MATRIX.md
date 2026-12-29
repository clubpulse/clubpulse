# Native verification matrix (RC1, owner-run)

**Status: Not run: no simulator, emulator or device available in this workspace.** Every result cell is blank on purpose. No RN-web image, browser capture or code reading counts as native evidence, and none is recorded here.

How to run it, device list and evidence conventions: `../phase-11/native/NATIVE_VERIFICATION_GUIDE.md`. Rows 1 to 24 are carried over unchanged from that guide; rows 25 to 31 are new for the notification tap correction (`expo/lib/notificationRoute.ts`, `expo/hooks/usePushNotifications.ts`). Fill each cell with PASS, FAIL or N/A, and attach evidence (screenshot or screen recording) named by row number and device.

| # | Check | How | iOS sim | Android emu | iOS device | Android device | Notes / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Safe areas | Notch and home-indicator devices, portrait and landscape; top bar and tab bar not under system UI | | | | | |
| 2 | Status bars | Light content on navy in every screen, including auth and WebView screens | | | | | |
| 3 | Bottom navigation | Tab bar does not cover content; last list item reachable | | | | | |
| 4 | Keyboard avoidance | Sign-in, onboarding, Report a concern, Ask the coach, Post a shift: focused field stays visible | | | | | |
| 5 | Android back | Back from a pushed screen, from a tab, from a modal sheet; no exit from inside a flow unexpectedly | n/a | | n/a | | |
| 6 | Existing gestures | Swipe back on iOS, pull to refresh, sheet dismissal | | | | | |
| 7 | Native scrolling | Long lists and forms; overscroll; no clipped bottom content | | | | | |
| 8 | Form controls | Text inputs, chips, switches, steppers; 44 pt (iOS) / 48 dp (Android) targets | | | | | |
| 9 | Date entry | Date of birth entry (day, month, year) with real keyboard; invalid date shows an error, not success | | | | | |
| 10 | Video playback | Existing technique video and replay playback | | | | | |
| 11 | Camera and upload | Existing record and upload flows; permission prompts appear with the existing text; decline path | | | | | |
| 12 | WebView hand-offs | Home and the four hub tabs load the website signed in; retry on offline; external links open outside the app | | | | | |
| 13 | Existing deep links | `clubpulse://` routes that already exist; unknown route fails safely | | | | | |
| 14 | Loading and error states | Airplane mode on first load and on refresh; StateNotice shows, Try again works | | | | | |
| 15 | Reduced motion | OS Reduce Motion on: opening animation, Magic, loaders, icons stop looping | | | | | |
| 16 | Dynamic text sizing | Largest iOS text size; Android font scale 1.3 and above; no clipped or overlapping text | | | | | |
| 17 | VoiceOver | Tabs, buttons, form labels, StateNotice announcements, back buttons | | n/a | | n/a | |
| 18 | TalkBack | Same set | n/a | | n/a | | |
| 19 | Junior pull-to-refresh, populated | Junior page with data: pull refreshes | | | | | |
| 20 | Junior pull-to-refresh, error | Break the network, open Junior page, pull: it retries and recovers | | | | | |
| 21 | Android tab bar and keyboard | Open a screen with a field inside a tab; tab bar hides while the keyboard is open and returns | n/a | | n/a | | |
| 22 | Club quick actions permissions | Club admin sees Invite, Post a shift, Members as before; a non-admin never reaches them; behaviour matches baseline commit `97777eb5` | | | | | |
| 23 | Fonts | Inter and Barlow Condensed render; with the font files removed from the bundle the app still starts (fallback to system font) | | | | | |
| 24 | App start | Cold start to Home within a normal time; no hang on splash or opening animation | | | | | |
| 25 | Notification tap, app in foreground | Send a test push (Expo push tool, test account, existing id key e.g. `postId`) while the app is open; tap the banner: opens Community notifications | | | | | |
| 26 | Notification tap, app in background | Same push with the app backgrounded; tap: app resumes on Community notifications | | | | | |
| 27 | Notification tap, cold start | Force-quit, send the push, tap: app starts, signs in, then opens Community notifications once (no repeat after going back) | | | | | |
| 28 | Notification tap, signed out | Signed out, tap a push: lands on sign-in, never on Community notifications; after sign-in nothing navigates by itself | | | | | |
| 29 | Notification tap, locked or Community off | Locked test account, or a build with `EXPO_PUBLIC_COMMUNITY_ENABLED` not true: tap does not navigate | | | | | |
| 30 | Notification tap, hostile payload | Push with `data` of `{"route":"/store"}`, `{"url":"https://example.com"}` and no id key: the app opens and stays where it is; nothing external opens | | | | | |
| 31 | Junior account notification tap | Junior test account with and without parental consent: tap opens only what the destination screen already allows | | | | | |

## Reporting
For each FAIL give the row, device, OS version, steps and a recording. Do not mark a row PASS from an RN-web preview or a browser. Rows 17 and 18 need VoiceOver and TalkBack respectively.
