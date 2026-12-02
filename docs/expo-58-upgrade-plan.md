# Expo SDK 54 → SDK 58 upgrade plan

Status: phases 0 and 1 are done on this draft branch. Do not merge, and do not ship a store build from this branch, until the device checklist below has been run on a physical iPhone and a physical Android phone.

The spike started from `main` at `e7b9e92` (the transitive audit pins from #241). [PR #242](https://github.com/clubpulse/clubpulse/pull/242) has since merged as `8033847`. This branch now contains that commit, with the SDK 54 workarounds removed. See [PR #242](#pr-242).

This environment has no Xcode, no Android SDK build, and no physical device. EAS builds and store submission were not run. Native compile and on-device behaviour are still open.

## What the spike actually did

Working directory: `expo/`. Node `22.23.4` (SDK 58 requires Node `^22.13.0`, `^24.3.0`, or `>=26`). CI already uses Node 22.

`npx expo install expo@^58.0.0 --fix` failed immediately because `expo/node_modules` was empty (`Cannot determine the project's Expo SDK version`). The path that worked:

```bash
npm install expo@^58.1.0
npx expo install --fix
```

The first `--fix` installed the SDK 58 set, then the CLI crashed because that install removed `@expo/cli/node_modules/@expo/require-utils` out from under the running process. A second `npx expo install --fix` reported `Dependencies are up to date`. Resolved `expo` is `58.1.0`, React `19.3.0`, React Native `0.88.1`.

`npx expo prebuild --no-install` completed and wrote `ios/` and `android/`. Those directories were inspected and deleted. The app stays on Continuous Native Generation: there is still no committed `ios/` or `android/`. Prebuild rewrites `package.json` scripts to `expo run:ios` / `expo run:android` when those folders exist; the committed scripts stay `expo start --ios` and `expo start --android`.

## Result of the checks

| Check | Result |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`, TypeScript 6.0.3) | Exit 0, after the WebView types patch below. |
| `npx expo-doctor@1.21.9` | 19 of 20. The failure is the direct `@expo/config-plugins` dependency, which doctor says to ignore when a config plugin still requires that package. |
| `npm audit --audit-level=high` in `expo/` and at the repo root | Both exit 0, after merging #242 and deleting its workarounds. One moderate remains in `expo/` (`terser@5.51.2`). The root tree has no findings. `tar`, `query-string`, and `decode-uri-component` are absent. `@expo/cli@58.1.22` depends on `multitars@1.0.3`. The audit job in `.github/workflows/ci.yml` still fails the workflow (`continue-on-error` stays off). |
| `npx expo lint` | Exit 1. The Expo app has no ESLint install. The command asks for ESLint `>= 8.57.0`. The repo root ESLint config ignores `expo/**`. |
| Tests | The Expo package has no test script and no test files. Root Jest excludes `expo`. Nothing in this spike changes the web app, so the web suite was not re-run. |
| `npx expo config` and `npx expo prebuild --no-install` | Both succeed after the config edits below. |

WebView stays on Expo's bundled `react-native-webview@14.0.1`. That release declares `class WebView<P = undefined>`, and `WebViewProps & undefined` collapses to `never`, so every prop in `expo/app/web.tsx` and `expo/components/Turnstile.tsx` failed. The repo has no other patch mechanism, so `patch-package` applies the one-line fix: the default generic is `{}`. The patch is `expo/patches/react-native-webview+14.0.1.patch`, and `expo/package.json` runs `patch-package` on `postinstall`. Re-applying it against a clean copy of 14.0.1 succeeds, and `npm run typecheck` then exits 0. `16.0.0` also fixes the types, and it is not the bundled version, so it was not taken. The Android file-chooser storage report ([react-native-webview#4062](https://github.com/react-native-webview/react-native-webview/issues/4062)) is unchanged by a types patch and stays on the device checklist.

## 1. Inventory

SDK 58 bundled versions are from `packages/expo/bundledNativeModules.json` on the `sdk-58` branch, confirmed by the install.

### Expo and React Native

| Package | Locked on SDK 54 | Installed for SDK 58 | Notes |
| --- | --- | --- | --- |
| `expo` | 54.0.37 | 58.1.0 | |
| `expo-router` | 6.0.24 | 58.0.33 | Major line moves from 6 to the SDK number, starting at SDK 55. |
| `expo-notifications` | 0.32.17 | 58.1.10 | |
| `expo-sensors` | 15.0.8 | 58.0.5 | Pedometer API used by `expo/lib/health.ts` is unchanged. |
| `expo-background-task` | 1.0.10 | 58.0.13 | `registerTaskAsync` / `BackgroundTaskResult` unchanged. |
| `expo-task-manager` | 14.0.9 | 58.0.14 | |
| `expo-build-properties` | 1.0.10 | 58.0.12 | |
| `expo-constants` | 18.0.14 | 58.0.16 | |
| `expo-device` | 8.0.10 | 58.0.5 | |
| `expo-font` | 14.0.12 | 58.0.12 | |
| `expo-linking` | 8.0.12 | 58.0.17 | |
| `expo-status-bar` | 3.0.9 | 58.0.5 | App uses `<StatusBar style="light" />` only. |
| `expo-web-browser` | 15.0.11 | 58.1.0 | Used by sign-up. |
| `expo-splash-screen` | (not direct; splash lived in `app.json`) | 58.0.15 | Added. The top-level `splash` key is no longer in the schema. |
| `react` | 19.1.0 | 19.3.0 | |
| `react-native` | 0.81.5 | 0.88.1 | |
| `react-native-screens` | 4.16.0 | 4.30.1 | Matches the SDK 58 pin. |
| `react-native-safe-area-context` | 5.6.2 | 5.11.1 | Matches the SDK 58 pin. |
| `@types/react` | 19.1.17 | 19.3.3 | |
| `typescript` | 5.9.3 | 6.0.3 | SDK 56+ pulls TypeScript 6 via `expo install --fix`. |
| `@expo/vector-icons` | 15.1.1 | 15.1.1 | Still satisfies the SDK 58 range `^15.0.2`. Deprecated upstream in favour of `@react-native-vector-icons/*`. It typechecks. Leave it for this upgrade. |
| `@react-native-async-storage/async-storage` | 2.2.0 | 2.2.0 | SDK 58 still pins 2.2.0. npm `latest` is 3.1.1. Stay on 2.2.0. |
| `@expo-google-fonts/syne` | 0.4.2 | 0.4.2 | Font assets, not a native module. |
| `react-native-url-polyfill` | 2.0.0 | 2.0.0 | Imported by `expo/lib/supabase.ts`. Left in place. |
| `@supabase/supabase-js` | 2.117.2 | 2.117.2 | JavaScript only. No React Native peer. |

### Third-party native modules

| Package | Version | RN 0.88 / React 19.3 / New Architecture | What to do |
| --- | --- | --- | --- |
| `@kingstinct/react-native-healthkit` | 16.2.0, which is `latest` (published 2026-10-12) | Peers: `react >=19`, `react-native >=0.79`, `react-native-nitro-modules >=0.35`. Its own devDependency is still React Native 0.81.5. No newer release. | Keep. There is no maintained drop-in replacement to switch to for this upgrade. `expo/lib/health.ts` already falls back to the pedometer if the native module fails to load. A failed EAS compile is the signal to revisit it. |
| `react-native-nitro-modules` | 0.37.2, `latest` | Peers are `*` for `react` and `react-native`. Required by HealthKit. No ProGuard keep rules in the package. | Keep. Release-build risk under R8 is called out below. |
| `react-native-health-connect` | 4.1.3, `latest` | Peers are `*` for `expo`, `react`, and `react-native`. New Architecture is supported (`com.facebook.react` applied when `newArchEnabled` is true). Ships `consumerProguardFiles`. The library `buildscript` still names Android Gradle Plugin 8.1.2; the app compiles with the SDK 58 plugin (AGP 9 compatible). | Keep. v4 absorbed the old `expo-health-connect` package, which this app does not use. |
| `react-native-webview` | 14.0.1, the SDK 58 pin and current `latest` | New Architecture works. Android min is API 24; this app is already 26. Types need the `P = {}` patch in `expo/patches/react-native-webview+14.0.1.patch`. | Decided. Stay on 14.0.1 plus that patch. |

Nothing else in `expo/package.json` is a native module. The app does not use `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, or `expo-updates`.

## 2. Breaking changes that touch this code

Expo did not ship React Native 0.82 or 0.84. SDK 54 is 0.81, SDK 55 is 0.83, SDK 56 is 0.85, SDK 57 is 0.86, SDK 58 is 0.88. The notes below cover the releases in that span, and only the items that match this repository.

### SDK 55 (React Native 0.83, React 19.2)

| Change | Where it shows up | Effort |
| --- | --- | --- |
| Legacy Architecture is gone. `newArchEnabled` is rejected by the config schema. | `expo/app.json`. The app was already `newArchEnabled: true`. The key is removed. Prebuild still writes `newArchEnabled=true` because that is now the only architecture. | Done in the spike. |
| Edge-to-edge is mandatory on Android. `edgeToEdgeEnabled` is gone. | Layouts already use `SafeAreaView` and `useSafeAreaInsets` (`expo/components/AppHeader.tsx`, `expo/components/Wide.tsx`, the screens). No code edit. The status bar and navigation bar insets can shift. | Device check, about half a day if a screen needs inset fixes. |
| `notification` in app.json was removed in favour of the plugin. | Already on the `expo-notifications` plugin. | None. |
| Listener subscriptions use `.remove()`. | `expo/hooks/usePushNotifications.ts` already calls `.remove()`. | None. |
| Minimum Node for this SDK was 20.19. SDK 58 raises it again (below). | `.github/workflows/ci.yml` uses Node 22. | None. |

### SDK 56 (React Native 0.85, React 19.2)

| Change | Where it shows up | Effort |
| --- | --- | --- |
| `expo-router` no longer depends on React Navigation. Imports from `@react-navigation/*` stop working beside the router. | No file imports `@react-navigation`. The forked stack still has `screenLayout`, a custom `header`, `sceneStyle`, `backBehavior`, and `href: null`. `expo/app/_layout.tsx` and `expo/app/(tabs)/_layout.tsx` typecheck. The codemod is not needed. | None at compile time. Navigation, the custom back bar, swipe-back, and the auth redirect need a device pass. Budget one day if a behaviour regresses. |
| Hermes v1 is the default. The SDK 56 memory regression with `react-native-worklets` / Reanimated was fixed in SDK 57. | This app imports neither package. `expo-build-properties` in SDK 58 defaults `useHermesV1` to true. Turning it off also requires building React Native from source. | Leave the default. Watch startup and memory on device. |
| iOS deployment target is 16.4. Xcode 26.4 was the SDK 56 floor. | Generated `project.pbxproj` has `IPHONEOS_DEPLOYMENT_TARGET = 16.4` in every configuration. iPhone 7 and earlier drop off. | None in config. The EAS image has to be new enough; profiles in `expo/eas.json` do not pin an image, so EAS will pick the SDK 58 default. Confirm the image name in the first build log. |
| TypeScript 6. | `expo/package.json` devDependencies. | Done. The strict React Native types are the SDK 58 row below. |
| `expo/fetch` becomes `globalThis.fetch`. | `expo/lib/supabase.ts` uses the global fetch through `@supabase/supabase-js`. | Device-test sign-in, token refresh, and the app-session POST in `expo/app/web.tsx`. If auth requests fail, set `EXPO_PUBLIC_USE_RN_FETCH=1` as the opt-out. Half a day if that is required. |
| `@expo/vector-icons` is no longer pulled in by `expo`, and is deprecated. | Already a direct dependency. Icons typecheck after a small color-type fix. | Do not migrate icon packages in this upgrade. |

### SDK 57 (React Native 0.86, React 19.2)

React Native 0.86 is documented as having no user-facing breaks from 0.85. `expo prebuild` now cleans `ios/` and `android/` unless `--no-clean` is passed. This repo does not commit those folders, and EAS runs prebuild itself. No app change.

### SDK 58 (React Native 0.88, React 19.3)

| Change | Where it shows up | Effort |
| --- | --- | --- |
| Strict TypeScript API is the default. Deep `react-native/Libraries/*` imports are type errors. Refs use instance types (`ScrollViewInstance`, `TextInputInstance`). `StyleSheet.absoluteFillObject` is gone; `absoluteFill` remains. `ColorValue` includes `null`, which `@expo/vector-icons` rejects. `FlatList` empty/footer slots reject `null`. | Fixed in the spike: `expo/app/(tabs)/_layout.tsx` (icon color), `expo/app/community/chat/[id].tsx` (scroll ref), `expo/app/register-child.tsx` (text-input refs), `expo/app/web.tsx` (`absoluteFill`), `expo/app/(tabs)/club.tsx` and `expo/components/CompanionChat.tsx` (`null` → `undefined`). No file imports `react-native/Libraries/*`. `InteractionManager`, the `Touchable` export, `Modal`'s `animated` prop, and the removed `StatusBar` props are unused. `expo/app/(tabs)/club.tsx` uses `animationType`. | Done. |
| `react-native-webview@14.0.1` types. | `expo/patches/react-native-webview+14.0.1.patch` changes the default generic to `{}`. The dependency stays `14.0.1`. | Done. `npm run typecheck` exits 0. |
| iOS scene lifecycle. Prebuild writes `SceneDelegate.swift` (`ExpoAppSceneDelegate`) and `UIApplicationSceneManifest`. The window is created in the scene delegate. | No custom `AppDelegate` in the repo. URL schemes in the generated plist are `clubpulse` and `com.clubpulse.app`. | Device-test the password-reset link and a cold start from a notification. Budget a day if links fail to arrive in `Linking.useURL()`. |
| R8 minify is on for Android release (`android.enableMinifyInReleaseBuilds=true` in the generated `gradle.properties`). | Health Connect ships keep rules for `dev.matinzd.healthconnect.records.**`. Nitro does not ship keep rules. | Do not turn R8 off up front. The first release-mode internal build has to open Health Connect step reads. If that crashes only in release, set `android.enableMinifyInReleaseBuilds` to `false` under `expo-build-properties` and rebuild. One day if that happens. |
| `shouldShowAlert` on the notification handler is deprecated. Foreground notifications are shown unless the handler says otherwise. | `expo/hooks/usePushNotifications.ts` already returns `shouldShowBanner`, `shouldShowList`, `shouldShowAlert`, sound, and badge. It typechecks. | Optional cleanup later. Behaviour stays "show it". Confirm on a device. |
| `Linking.parse()` no longer decodes query values twice. | `expo/app/reset-password.tsx` reads `Linking.useURL()` and parses the hash with `URLSearchParams`. It does not call `Linking.parse()`. `expo/app/auth/forgot-password.tsx` uses `Linking.createURL('/reset-password')`. | Device-test one emailed reset link. |
| Splash left the app config schema. | `expo/app.json` now passes the same image, `contain`, and `#04091A` to the `expo-splash-screen` plugin. Prebuild still emits `UILaunchStoryboardName` = `SplashScreen`. | Done. |
| Node engines. | `react-native@0.88.1` requires `^22.13.0 \|\| ^24.3.0 \|\| >=26`. | CI is already Node 22. Local spike used 22.23.4. |
| Router server output and async routes default on for web. | This package is not exported for web. | None, unless someone later runs `expo export`. Set `web.output` to `"static"` at that point. |
| Generated plist has `UIRequiresFullScreen` false, and `orientation` stays `"default"`. On the iOS 27 SDK a resizable window is the normal case. | `expo/components/Wide.tsx` already centres wide layouts. | Rotate an iPhone and an iPad during the device pass. No iPhone Duo work in this upgrade. |

`expo prebuild` also prints two non-blocking notices: `ios.config.usesNonExemptEncryption` is ignored because `ios.infoPlist.ITSAppUsesNonExemptEncryption` is already set, and the root `backgroundColor` / Android `userInterfaceStyle` need `expo-system-ui` to apply before first paint. Doctor does not require that package. It is optional.

### React Native 0.82 through 0.88, mapped onto our files

| Release | What reached this app |
| --- | --- |
| 0.82 | Legacy architecture removed. Already on the New Architecture. |
| 0.83, 0.84 | No call site matched a removed API. |
| 0.85 | Hermes v1 and the new animation backend. `Animated` is used in `expo/components/Magic.tsx`, `expo/components/auction/AuctionVisuals.tsx`, and `expo/app/warmup/item/[id].tsx`. Compile is clean. Watch those animations on device. |
| 0.86 | Documented as no user-facing breaks. |
| 0.87 | Strict types and the API removals. This is the source of the ref, color, and `absoluteFill` edits. |
| 0.88 | Documented as no further user-facing breaks on top of 0.87, plus the scene delegate Expo now generates. React is 19.3.0. |

### expo-router 6 → 58

| SDK | Router change | This app |
| --- | --- | --- |
| 55 | Native tabs, toolbars, zoom transitions, safe area inside native tabs. | Uses the JavaScript `<Tabs>` in `expo/app/(tabs)/_layout.tsx`, not `NativeTabs`. |
| 56 | Fork away from React Navigation. | No `@react-navigation` imports. Custom header in `expo/components/AppHeader.tsx` still typechecks as the header render prop. |
| 57 | Android toolbar badges. | Unused. |
| 58 | Deterministic navigation state, less of the forked React Navigation surface, server output by default on web. | No `expo-router/react-navigation` import and no custom navigator. `useRouter`, `useSegments`, `useNavigation`, `Link`, `Redirect`, `Stack`, `Tabs`, `useLocalSearchParams`, and `useFocusEffect` typecheck. The auth gate in `expo/app/_layout.tsx` (`replace` to sign-in, and the `reset-password` exception) is the behaviour to re-check on device. |

## 3. Config and native

Continuous Native Generation. EAS Build runs prebuild. Do not commit `ios/` or `android/`.

`expo/eas.json` is unchanged. `cli.version` stays `>= 16.0.0`, `appVersionSource` stays `remote`, and the production profile still has `autoIncrement`. No profile pins an image. The first SDK 58 build log should be checked for the Xcode image: SDK 56 required Xcode 26.4, and SDK 58's prebuild emits the iOS 27 scene lifecycle. Leave the image unpinned so EAS selects the SDK 58 default.

| Setting | Spike result |
| --- | --- |
| iOS deployment target | 16.4, written by prebuild. Not set in `app.json`. |
| Android minSdk | 26, from `expo-build-properties`. Health Connect requires 26. React Native 0.88's own floor is 24. WebView 14's floor is 24. |
| Android compileSdk / targetSdk | 37 and 36, the SDK 58 defaults (`ExpoRootProjectPlugin` falls back to version catalog `compileSdk` 37 and `targetSdk` 36). Not overridden. |
| New Architecture | On. The `app.json` flag is removed because the schema rejects it. |
| R8 | On in release. |
| Hermes v1 | On, by the `expo-build-properties` default. |
| Deep link scheme | `clubpulse`, plus `com.clubpulse.app` on iOS. Android intent filter uses `clubpulse`. |
| Bundle id / package | Unchanged: `com.clubpulse.app`. |

Permissions the generated project actually contains:

- iOS Info.plist: camera, microphone, motion, Health share, Health update. Entitlements: HealthKit, and `aps-environment` (development on a local debug prebuild; EAS sets the store value). HealthKit background delivery is absent, matching `"background": false`.
- iOS background modes: `fetch` (from `expo-task-manager`) and `processing` (from `expo-background-task`, identifier `com.expo.modules.backgroundtask.processing`).
- Android: `ACTIVITY_RECOGNITION`, `CAMERA`, `android.permission.health.READ_STEPS`, `android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND`, plus the template's `INTERNET`, `VIBRATE`, storage permissions capped at API 32, and `SYSTEM_ALERT_WINDOW`. Health Connect's rationale intent and `ViewPermissionUsageActivity` alias are present.

`expo-updates` is not a dependency. The generated manifest has updates disabled. This upgrade cannot be rolled back with an OTA update. Rollback is a previous store binary.

## 4. Phases and effort

Days are engineering time, not a calendar schedule. Phases 0 and 1 are done on this branch.

| Phase | Work | Days | Blocked on |
| --- | --- | --- | --- |
| 0. Spike | Install, schema fixes, the type edits, prebuild proof, this document. | Done | |
| 1. WebView types and #242 cleanup | Stay on `react-native-webview@14.0.1` with the `patch-package` fix. Merge `8033847`, delete the vendor port and the `tar` / `decode-uri-component` overrides, keep the strict audit job. `npm run typecheck` exits 0. `npx expo-doctor@1.21.9` is 19/20. | Done | |
| 2. First native build | EAS `preview` (internal distribution) for iOS and Android, release configuration. Fix compile failures in HealthKit, Nitro, Health Connect, or WebView if the AGP 9 / RN 0.88 combination fails. | 1 if it compiles. 2 to 3 more if a native module fails. | A person who can run EAS. Not run here. |
| 3. Device checklist | Section 5, on one iPhone (16.4 or newer) and one Android phone (8.0 or newer, with Health Connect). Include one release-mode build so R8 is actually exercised. | 2 | Physical devices. |
| 4. Store rollout | TestFlight internal and Play internal, then production with a phased iOS release and a staged Play rollout. | 1 of human store work, after phase 3 is clean. | Store access. |

If phase 2 compiles on the first try, the remaining work is about 4 days (the build, the device pass, and the store step). If Nitro or Health Connect fails to compile, add the extra build-fix time before any device pass. Do not start the store rollout on a debug build.

## 5. On-device checklist

Use a release internal build, not Expo Go. HealthKit, Health Connect, and push tokens are not in Expo Go. Cover airplane mode and a normal network for the rows marked offline.

| Area | What to do | Pass |
| --- | --- | --- |
| Sign-in | Email sign-in, sign-up, and forgot-password on `expo/app/auth/*`. Confirm the session survives a kill and relaunch (`expo/lib/supabase.ts` persists to AsyncStorage). Sign out. | Session returns. Forgot-password opens a `clubpulse://reset-password` link and `expo/app/reset-password.tsx` accepts the new password. |
| Turnstile | With the site key present, complete the check on sign-in, sign-up, and forgot-password. Reset after a failed attempt (`Turnstile` `reset()`). | A token is posted and the request is accepted. With the key unset, the widget is absent and local sign-in still works. |
| Push | Allow notifications after the steps prompt (`usePushNotifications` waits on `afterFirstStepsSync`). Background the app and send a test push. Tap it. | Token is stored for the signed-in profile. A foreground notification is shown. The tap opens the app. |
| HealthKit | On iPhone, allow Apple Health, walk, and pull to refresh steps. Deny on a second install and confirm the pedometer fallback. | Steps come from Apple Health when allowed, and from the motion sensor when Health is refused. No second permission sheet on the next launch. |
| Health Connect | On Android, allow step read, then the background read. Confirm a wearable source is de-duplicated. Deny and confirm the card says access is denied. | Steps show, and a later locked-phone sync still reads after background access is granted. |
| Background task | Force-stop is expected to cancel it. Leave the app installed, charge the phone, and reopen the next day. | Yesterday's steps have been sent without opening the app in between, on at least one platform. iOS may skip Low Power Mode; that is the OS, not a failure. |
| Video upload | From coaching or the Action Replay row, open `/analyse` with the camera flag (`expo/lib/menu.ts`, `expo/app/(tabs)/coaching.tsx`, `expo/app/web.tsx`). Record a clip and upload. | The file lands in the `session-videos` bucket and analysis starts. On Android, the camera permission prompt happens once, and the WebView file chooser returns the clip. Also try a gallery pick and an offline load: the screen shows the connection error and Try again. |
| Router and links | Cold start, tab history, the custom back button, swipe from the left edge, a wide iPad layout, and rotation. Open `clubpulse://reset-password` from outside the app. | Auth gate sends a signed-out person to sign-in and does not trap the reset screen. Back from a pushed screen returns to the previous tab. |
| Offline | Airplane mode after a successful sign-in. Open Home, the wallet, and a WebView page. | Cached screens render. Step sync fails quietly and retries when the network returns. WebView shows the error state rather than a blank screen. |

## 6. Rollout and rollback

1. Merge only after phase 3. This draft is the plan and the spike, not the release.
2. EAS `preview` for both platforms, internal distribution. Do not submit.
3. Install that binary on TestFlight internal testing and the Play internal track. Run the checklist on those binaries, including the release-mode Health Connect read.
4. Production build. `autoIncrement` and remote version source are already set. Use a phased iOS release and a staged Play percentage.
5. Halt the rollout if sign-in, Health step reads, push, or video upload fail. Those four are the stop conditions.

Rollback is the previous store binary (the SDK 54 build already in the stores). Ship that binary again and halt the phased release. There is no OTA channel to flip: `expo-updates` is not installed, and the generated native project has updates disabled. A JavaScript-only revert will not run inside a binary that already contains the SDK 58 native modules.

`eas.json` environment values stay as they are. This upgrade does not change Supabase, Vercel, domains, the bundle id, or the EAS project id.

## 7. PR #242

[PR #242](https://github.com/clubpulse/clubpulse/pull/242) merged to `main` as `8033847`. It was an SDK 54 audit stopgap: an override to `tar@8.0.5`, a direct dependency on `expo/vendor/decode-uri-component`, and an override that forced `query-string` onto that folder. It also makes the Expo `npm audit --audit-level=high` job fail the workflow.

This branch merged that commit and then deleted the workarounds, because SDK 58 already removes the vulnerable packages:

- `expo/vendor/decode-uri-component/` is gone.
- `expo/package.json` has no `decode-uri-component` file dependency, and the `tar` and `decode-uri-component` overrides are gone.
- `@expo/cli@58.1.22` depends on `multitars@1.0.3`. `tar`, `query-string`, and `decode-uri-component` are absent from `expo/package-lock.json`.
- `npm audit --audit-level=high` exits 0 in `expo/` and at the repo root. The moderate `terser@5.51.2` finding that #242 left in place is still in `expo/`.
- `.github/workflows/ci.yml` still has no `continue-on-error` on the audit job. `src/__tests__/security.ci-config.test.ts` still expects that.

The #241 overrides (`cross-spawn`, `glob`, `minimatch`, `node-forge`, `undici`, `postcss`, `image-size`, `ws`) stay in `expo/package.json`. The SDK 58 install succeeds with them.

## Open decisions

1. **WebView types.** Decided. Stay on bundled `react-native-webview@14.0.1` and patch the default generic to `{}` with `patch-package` (`expo/patches/react-native-webview+14.0.1.patch`). That keeps `expo-doctor` on the bundled version. `npm run typecheck` exits 0. The video-upload device test still has to cover the Android file chooser ([react-native-webview#4062](https://github.com/react-native-webview/react-native-webview/issues/4062)), because the patch is types only. `expo/app/web.tsx` still passes `decelerationRate="normal"`.
2. **`@expo/config-plugins` direct dependency.** `@kingstinct/react-native-healthkit@16.2.0` does `require("@expo/config-plugins")`, and SDK 58 nests that package under `expo` and `@expo/cli`, so `expo config` and prebuild fail without a direct dependency. 16.2.0 is the latest HealthKit release, so there is no version that already imports `expo/config-plugins`. Keep the direct dependency and accept the doctor warning until that plugin changes. Removing it breaks prebuild.
3. **R8.** Leave it on for the first release build. Opt out only if Health Connect or Nitro crashes in release and not in debug.
4. **`expo-system-ui`.** Install only if the native window background and Android dark style must be correct before the first React frame. Doctor and prebuild succeed without it.

## What a person or a physical device has to do

- Run the EAS preview builds and read the Xcode / Gradle logs. This environment cannot compile the iOS or Android projects.
- Install the binaries on a physical iPhone and a physical Android phone and run the checklist. Simulators will not prove push, HealthKit, Health Connect background read, or the background task.
- Confirm the Play Console health declaration still matches step read plus background read, and that the template permissions did not add a declaration the store listing does not expect.
- Operate TestFlight, the Play internal track, and the phased production rollout.
- Decide the remaining open items: the direct `@expo/config-plugins` dependency, whether a release crash means turning R8 off, and whether `expo-system-ui` is worth adding.
