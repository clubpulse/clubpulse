# Release configuration investigation (version and Community flag)

Status: investigation and recommendation only. **No version, flag or build configuration was changed.** Evidence is git history and file contents; production configuration was not inspected.

## 1. Version: `app.json` 1.1.0 vs `RELEASE.md` 1.0.0
- `app.json` `version` is **1.1.0**, set on 17 December 2026 by commit `076abd11` ("bump version to 1.1.0 for SDK 57 runtime"). That commit also changed `expo.routes.test.ts` and `expo.home-parity.test.ts`, which now assert 1.1.0; `expo.analysis-opens.test.ts` also expects it. So 1.1.0 is the deliberate, tested value.
- `RELEASE.md` says "Version stays 1.0.0". It was last changed on 9 December 2026 (`acdbb2a6`), eight days before the bump, and was not updated.
- Why it matters: `runtimeVersion` uses the `appVersion` policy, so the version string is the OTA runtime. A binary built as 1.1.0 accepts only 1.1.0 updates, and `expo.copy-voucher-code.test.ts` refers to a "1.1.0 binary" already in the field.
- **Intended configuration:** 1.1.0. **Recommended resolution:** update `RELEASE.md` to 1.1.0 and note the runtime-version consequence. Do not change `app.json`. (Documentation change; needs owner approval only because release documents are the owner's.) Build numbers remain owned by EAS (`appVersionSource: remote`, `autoIncrement`); `RELEASE.md` mentions a build 13 label that is only informational.

## 2. Community: `eas.json` true vs `RELEASE.md` and `PARITY.md` off
- `eas.json` sets `EXPO_PUBLIC_COMMUNITY_ENABLED` to `"true"` in development, preview and production. This was added on 17 December 2026 by `c3c5f2a2` ("Expo: expo-updates (OTA) and Community on in builds"), whose message says it is on "on purpose"; the same commit changed the test guards so only the Community flag is allowed on, and Store, Volunteers and Deals stay off. `expo.routes.test.ts` asserts exactly this ("switches only the Community flag on in the build profiles").
- `RELEASE.md` (line 59) says "Community is off in this build" and `PARITY.md` (line 60) says "No Expo flag is on in `eas.json`; Community stays off". Both pre-date 17 December and were not revised. `PARITY.md` also says not to set the flag "until the website's Community has passed the smoke test in `COMMUNITY.md` and moderation is staffed", and `constants/features.ts` carries the same condition. `RELEASE.md` adds: before a build that turns it on, update App Privacy answers and age rating and add a moderation contact.
- **Intended configuration (from the code and tests):** Community on in builds, behind the server-side `COMMUNITY_ENABLED` flag on the website, which still decides whether the pages and API respond. The documents are stale; the preconditions in them have not been shown to be met.
- **Unverified:** whether the website's production `COMMUNITY_ENABLED` is on, whether the smoke test passed, whether moderation is staffed, and whether App Privacy and age-rating answers were updated. None can be established from the repository.
- **Recommended resolution:** (1) owner confirms the intent; (2) update `RELEASE.md` and `PARITY.md` to describe the true state and keep the preconditions as an explicit release checklist; (3) before any production build, verify the preconditions above and the website flag read-only; (4) if the preconditions are not met, the safe option is to set the flag to `"false"` in the production profile only, which requires changing `eas.json` and the test that expects it on. That is a flag change and needs explicit owner approval; it was not made.
- Junior behaviour is unaffected by this flag in the app: under-18s have no Community tab and the Community API refuses them (`PARITY.md`); that is a separate server rule.

## 3. Other observations
- `eas.json` contains the Supabase project URL and a publishable (anon) key. That key is designed to be public and is also embedded in any shipped binary; it is not reproduced here. The service-role key is not in the repository.
- `ios.buildNumber` and `android.versionCode` should be checked against EAS before any submission.

## 4. Owner decisions required
1. Confirm 1.1.0 as the release version and approve the `RELEASE.md` correction.
2. Confirm whether Community is intended on in production builds; confirm the preconditions; approve either the document update or the flag change.
