# RC1-D: native configuration and notification report

Implemented versus verified is separated throughout. **Nothing here was run on iOS, Android, a simulator, an emulator or a device.** RN-web evidence is not native rendering.

## 1. Release configuration (owner decisions: keep 1.1.0; keep Community on subject to safeguarding verification)
Verified from history and tests:
- Version 1.1.0: set in `076abd11` (17 December 2026, "bump version to 1.1.0 for SDK 57 runtime"). Asserted by `broadcast-skin.test.ts`, `expo.home-parity.test.ts` and `expo.analysis-opens.test.ts`. `runtimeVersion` policy is `appVersion`, so the runtime is 1.1.0. `eas.json` uses `appVersionSource: remote` and `autoIncrement`, so EAS owns build numbers. `RELEASE.md` saying 1.0.0 was stale.
- Community: `EXPO_PUBLIC_COMMUNITY_ENABLED` is `"true"` in the development, preview and production profiles of `eas.json` since `c3c5f2a2` (17 December 2026). `expo.routes.test.ts` asserts exactly this and that no Store, Volunteers or Deals flag is on. `PARITY.md` and `RELEASE.md` still said off.
Implemented: `expo/RELEASE.md` and `expo/PARITY.md` updated to the approved configuration (version 1.1.0; Community on in all three profiles; production value of the website flag `COMMUNITY_ENABLED` stated as unverified; notification tap section added). `app.json` and `eas.json` were verified only and not edited. No other flag changed. Inter, Barlow Condensed and the font fallback are untouched.
Community safeguarding status (from code and tests only, not run on a device): under-18s see a locked "18+ only" Community screen in the app (`PillarScreen` `lockedForJunior`), the Community pages and API refuse them without consent (`community.adults-only.test.ts`, `community.juniors-switch.test.ts`, `community.launch-tab.test.ts`), and the account lock screen applies from `GET /api/account/lock`. Unverified: production values of `COMMUNITY_ENABLED`, `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS`, `COMMUNITY_CROSSBAND_ENABLED`, moderation staffing, App Store privacy answers and age rating. Junior Wellness is handled by RC1-C.

## 2. Notification tap navigation (owner approved the isolated, permission-aware correction)
Implemented:
- `expo/lib/notificationRoute.ts`: pure `routeForNotification(data, { signedIn, communityEnabled, accountLocked })`. Returns the single existing path `/community/notifications` or `null`. It reads only the presence of the known id keys the server sends (`connectionId`, `postId`, `requestId`, `sessionId`, `shortageId`, plus companions `from`, `userId`); values must be short non-empty strings and are never used in a path or URL; any extra key, non-object, array, number, empty or oversized value, or a payload with no known id (such as a safeguarding alert) is ignored.
- `expo/hooks/usePushNotifications.ts`: the response listener now calls it; a cold-start tap is read once with `getLastNotificationResponseAsync()` after sign-in; notification ids already handled are not acted on twice; navigation is `router.push(path)` with the returned path only. A second argument `accountLocked` is passed from the auth gate (`expo/app/_layout.tsx`, one-line change: `usePushNotifications(!!session, !!lock)`).
- It adds no access: the destination screen and API keep applying age, parental consent, lock, role and linked-player rules. Signed-out taps, Community-off builds and locked accounts do nothing. No store, wallet, scratch-card or other parked route is reachable. No server payload change, no new dependency, no new route.
- Tests: `src/__tests__/expo.notification-tap.test.ts` (12 tests, pass): each known key, companions, signed out, flag off, locked, empty and malformed payloads, route/URL/kind keys, URL-like values inert, fixed destination exists in the layout, hook wiring (listener, cold start, dedupe, only `router.push(path)`, no `Linking`/`openURL`, lock passed from the gate, no parked routes). All 16 existing `expo*` test files still pass (174 tests).
Verified: native `tsc --noEmit` clean; ESLint clean on the new test; emoji lint clean.
**Not verified:** foreground, background and cold-start behaviour on a real device (matrix rows 25 to 31); that the router is ready when a cold-start tap is processed; whether the notification identifier is stable across the launch response and the listener on both platforms. The foreground "received" listener is unchanged and does not navigate.

## 3. Native verification matrix
`NATIVE_VERIFICATION_MATRIX.md`: 31 rows (24 from the Phase 11 guide, 7 new for notifications), all results blank, status "Not run".

## 4. Media provenance
`../MEDIA_PROVENANCE_REGISTER.md`; `MEDIA_ASSET_REGISTER.md` updated. Net Lab stills: renders of ShiftUp's own procedural scene, generation record missing, owner to confirm. Brand icons: ShiftUp brand artwork from the December 2026 brand kit, authorship to confirm. Nothing approved as third-party licensed; no replacement made.

## Files
`expo/lib/notificationRoute.ts`, `expo/hooks/usePushNotifications.ts`, `expo/app/_layout.tsx`, `expo/RELEASE.md`, `expo/PARITY.md`, `src/__tests__/expo.notification-tap.test.ts`, `docs/design-v7-clean/rc1/native/*`, `docs/design-v7-clean/rc1/MEDIA_PROVENANCE_REGISTER.md`, `docs/design-v7-clean/MEDIA_ASSET_REGISTER.md`.
