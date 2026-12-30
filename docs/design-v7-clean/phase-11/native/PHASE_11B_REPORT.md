# Phase 11B report: native font, remaining presentation, verification guide

Evidence level: source reading and `tsc` only. No simulator, emulator or device. Nothing here is native rendering evidence.

## Inter
- Package: `@expo-google-fonts/inter` 0.4.3, licence `MIT AND OFL-1.1` (fonts under the SIL Open Font Licence), free. Same family as the existing `@expo-google-fonts/barlow-condensed`; no other Inter package, no duplicate. Expo-compatible (pure JS plus bundled font files, loaded by the existing `expo-font` 57.0.4; no native module added).
- Dependency changes: `expo/package.json` +1 line (`@expo-google-fonts/inter: ^0.4.3`); `expo/package-lock.json` +7 lines (one package entry). Installed with `npm install --ignore-scripts`.
- Loading: `app/_layout.tsx` loads Inter 400, 500, 600 and 700 beside Barlow Condensed 600, 700 and 800 in the existing `useFonts` call. The opening animation now starts when fonts are loaded **or** when loading fails (`fontsLoaded || !!fontError`); before, a font failure would have held the opening. Fallback on failure or before load is the phone's system font.
- Tokens: `constants/theme.ts` adds `ui = { regular, medium, semi, bold }` (one family name per weight, because Android ignores `fontWeight` for custom families). `fonts.regular`, `fonts.small` and `fonts.title` use it (87 uses of `fonts.title` across the app), as do `StateNotice` and the workspace `Kit`. Barlow Condensed headings and tabular numerals are unchanged. Screens with their own ad-hoc styles still use the system font until moved to the tokens; this is deliberate to avoid per-screen edits.

## Remaining native presentation (presentation only)
Commit `a1af1301`.
- Full-screen loading in Academy, Academy progress, Lesson, Warm-up readiness, Community feed and Community profile now uses the shared `StateNotice`.
- Text under 12 points raised to 12 in Warm-up (item, routine, section), Academy plan, Store, Deals, Auction room (parked screens: token and contrast only, nothing activated).
- Touch targets raised to 44 points: My students filter pill, Clubs nearby follow, Community feed action, Community profile picker.
- Chat bubble radius 18 to 12.
- Reduced motion: already handled through `useReducedMotion` in Magic, MotionIcon, Glyph, ApplauseIcon, LogoLoader and OpeningAnimation; no additional change was needed. Not covered: the one-shot reveal animation in the parked `scratch-cards` screen.
- Not changed: onboarding, onboarding-edit, the pillar components and Community screens already met the token checks used (radius, shadows, small text, targets); reviewed by grep, not visually.
- No routes added, no feature flags, permissions, auth, WebView configuration or request code touched. `cd expo && npx tsc --noEmit` is clean.

## Documents
- `NATIVE_VERIFICATION_GUIDE.md`: owner-run guide for the iMac and a 24-row checklist with empty result columns.
- `RELEASE_CONFIGURATION_INVESTIGATION.md`: version 1.1.0 is the tested intent; `RELEASE.md` and `PARITY.md` Community text is stale relative to `c3c5f2a2`; preconditions unverified; recommendations, nothing changed.
- `NOTIFICATION_TAP_PROPOSAL.md`: the handler is an unfinished stub from its first commit; the push payload has ids only and no route; a minimal safe handler is proposed, not activated.

## Not done / limits
Nothing run on a platform. VoiceOver, TalkBack, dynamic type, keyboard behaviour, deep links and WebView hand-offs are unverified. Inter rendering is untested on device. Some screens still use the system font.
