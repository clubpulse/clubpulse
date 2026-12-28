# Native verification guide (owner-run, Apple Silicon iMac)

Status: **nothing in this guide has been run.** Phase 10 and Phase 11 evidence for the native app is RN-web only and must not be described as iOS or Android rendering. This guide lets the owner produce real simulator, emulator and device evidence using infrastructure that already exists. Fill in the Result column yourself.

## Rules
- No `eas` command, no EAS build, no paid build service. Do not publish to the App Store or Google Play.
- No large system installs without approval. Use Xcode, iOS Simulator, Android Studio and any emulator image already on the machine. If something is missing, stop and ask.
- Work on a throwaway account with synthetic data. Do not use real junior records. Do not mutate production data: the app's default API is production (`EXPO_PUBLIC_API_URL`), so use a local or test backend or read-only paths only.
- Do not change feature flags, versions or `app.json` / `eas.json` for testing; set environment variables in your shell for the session only.

## Compatibility facts (read from the repository, 29 December 2026)
| Item | Value |
| --- | --- |
| Expo SDK | 57 (`expo` 57.0.34 installed, `^57.0.0` declared) |
| React Native | 0.86.3, New Architecture on (`newArchEnabled: true`) |
| expo-router | 57.0.32 |
| expo-font | 57.0.4 |
| App version / runtime | 1.1.0, `runtimeVersion` policy `appVersion` |
| Bundle id / scheme | `com.clubpulse.app` / `clubpulse` |

Native modules in use that **Expo Go cannot run**: `@kingstinct/react-native-healthkit`, `react-native-nitro-modules`, Health Connect, `react-native-webview` (partly), `expo-updates`, background tasks. Expo Go is therefore not a valid test target. You need a **development build** (a locally compiled client). `eas.json` already defines a `development` profile with an iOS simulator build, but that requires EAS and is excluded. Use local prebuild and run instead, which is free and uses Xcode and the Android SDK you already have:
1. `cd expo && npm ci --ignore-scripts` (the lockfile now includes `@expo-google-fonts/inter`, see `PHASE_11B_REPORT.md`).
2. Check the versions above with `npx expo-doctor` (reports mismatches, changes nothing).
3. iOS: `npx expo run:ios` (generates `ios/` locally, builds with Xcode, launches the Simulator). Android: `npx expo run:android` (generates `android/`, uses the installed SDK and an existing AVD).
4. `ios/` and `android/` are generated and must not be committed. Check `git status` afterwards.
5. If `run:ios` or `run:android` asks to install CocoaPods, a JDK or an SDK platform you do not have, **stop and ask**; that is a system-level install.
If a local build is not possible, record that as the blocker rather than falling back to Expo Go or EAS.

Backend: set `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the shell to a local or test project. Do not point test accounts at production.

## Devices to record
Fill once: Mac model and macOS; Xcode version; iOS Simulator device and OS (suggest one small phone, one large phone, one iPad); Android Studio and emulator version; AVD device and API level; physical devices and OS versions.

## Evidence conventions
Name every capture with its platform: `ios-sim-`, `android-emu-`, `ios-device-`, `android-device-`. Never mix with RN-web or browser captures. Record screen recordings with `xcrun simctl io booted recordVideo file.mov` (simulator), the emulator toolbar (Android) or the OS recorder (device). Faces of real people must not appear.

## Checklist (section 10 of the Phase 11 brief)
Result values: Pass / Fail / Not run / Not applicable. Add the evidence file name and notes.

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

## Reporting back
Paste the filled table and the evidence folder into `docs/design-v7-clean/phase-11/native/` (or send them); do not describe anything as verified that is marked Not run.
