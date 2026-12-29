# Phase 11D report: authenticated verification, accessibility and cross-browser, production configuration

Date: 29 December 2026. Base `3c780950`. Docs only; `src/**` and `expo/**` were not touched.

| Deliverable | File | State |
| --- | --- | --- |
| Authenticated test matrix | `AUTHENTICATED_TEST_MATRIX.md` | Written. **No authenticated test run.** Blocker: no Supabase Auth, PostgREST, CLI or Docker daemon in the workspace; owner-run steps included. |
| Accessibility and cross-browser | `ACCESSIBILITY_AND_CROSS_BROWSER_REPORT.md` | Chromium only: 150 preview screens and 16 public pages. Firefox and WebKit blocked (Playwright download hosts refused). No device, no screen reader. |
| Production configuration checklist | `PRODUCTION_CONFIGURATION_CHECKLIST.md` | Read-only checklist; every production value **Unverified**. Local production-build check done. |

## Headlines
1. **`next build` fails at the type-check step** in the repository: `src/app/api/chat/coach/route.ts` exports `coachChatOpen` and `src/app/api/xi/webhook/route.ts` exports `signatureMatches`, which Next's route-type validation rejects. `tsc --noEmit` and Jest do not catch it. Both files date from before Phase 07. Needs a check of the Vercel build log and an owner-approved functional fix (move the helpers to `src/lib`; `src/__tests__/xi.webhook.test.ts` imports `signatureMatches` from the route). Treat as a **release blocker candidate** until the live build is confirmed.
2. A build of a patched throwaway copy (repository unchanged) completed: no source maps, bundles minified, `/dev-preview` and `/dev-preview/<screen>` return **404** with no banner and no sitemap entry. The 404 body still carries the serialised preview fixture (synthetic only). Low.
3. Web fonts are self-hosted by `next/font` in the build. The Content-Security-Policy is Report-Only.
4. Accessibility: no overflow at any width; real keyboard focus is visible on sampled pages; reduced motion removes all Web Animations on previews. Findings for Stream A: unnamed CV selects (High), non-keyboard-reachable scroll regions on 13 screens, step numerals at 2.58:1 and 3.48:1, 12 px secondary text at about 4:1, unnamed Academy progressbar, small mobile targets, text below 12 px.
5. Not verified anywhere: production environment values, authenticated behaviour, Firefox, Safari, Android Chrome, VoiceOver, TalkBack, 200 percent browser zoom.

## Verification run
Dev server and audit scripts were scratch only (`/tmp/d`); the dev server and the throwaway build were stopped and removed. No dependency added. No Jest run. No production access.
