# Public route inventory (CR-E scope)

Source: `src/app` tree, `next.config.ts` redirects and the before capture (`inventory.json`, 34 routes, all 200). Routes owned by other workstreams (Home, pillars, role pages, Pricing, Scores) are listed for completeness only. Status is updated as work lands.

| Route | Source | Owner | Status |
|---|---|---|---|
| `/safeguarding` | `src/app/safeguarding/page.tsx` (was `features/SupportPages`) | CR-E | redesigned |
| `/safeguarding/upload-consent` | `src/app/safeguarding/upload-consent/page.tsx` | CR-E | redesigned |
| `/faq` | `src/app/faq/page.tsx` | CR-E | redesigned |
| `/about` | `src/app/about/page.tsx` | CR-E | redesigned |
| `/our-story` | `src/app/our-story/page.tsx` | CR-E | redesigned |
| `/contact` | `src/app/contact/page.tsx` (+ layout metadata) | CR-E | redesigned |
| `/support` | `src/app/support/page.tsx` (+ `SupportSignposts`) | CR-E | redesigned |
| `/get-started` | `src/app/get-started/page.tsx` | CR-E | redesigned |
| `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password`, `/auth/email-sent` | `src/app/auth/*`, `components/auth/AuthShell` | CR-E | redesigned (frame only; forms untouched) |
| `/auth/login`, `/auth/signup` | redirect pages | CR-E | preserved redirect |
| `/auth/callback`, `/auth/confirm`, `/auth/signout`, `/auth/app-session` | route handlers | n/a | unchanged, no UI |
| `/join` | `src/app/join/page.tsx` (redirects to sign-up when signed out) | CR-E | redesigned |
| `/join/[token]` | `src/app/join/[token]/page.tsx` (signed-in outcome page) | CR-E | redesigned |
| `/waitlist/[clubId]` | `src/app/waitlist/[clubId]/page.tsx` | CR-E | redesigned; not-found state and form frame only, needs a club row to view the form |
| `/cv/[slug]` | `src/app/cv/[slug]/page.tsx` | CR-E | redesigned frame and not-found; `CricketCVCard` unchanged; needs a public CV row |
| `/badge/[key]` | `src/app/badge/[key]/page.tsx` | CR-E | redesigned (not exercised: keys from `badges-logic` only; verified 404 path) |
| `/scout/[token]`, `/live/[token]` | token pages | CR-E | not-found state redesigned; body unchanged (needs token rows; see notes) |
| `/analyse` | signed out: `AnalyseLanding`; signed in: app | CR-E (landing only) | redesigned |
| `/analyse/replay`, `/net-lab-replay/[ballId]` | signed-in product | n/a | signed-in app, out of scope |
| `/privacy`, `/terms`, `/refunds`, `/scratch-card-rules` | `components/legal/LegalPage` | CR-E | redesigned (typography, contents list and shell; text unchanged) |
| `/not-found` (404) | `src/app/not-found.tsx` | CR-E | redesigned |
| `/checkout/start`, `/onboarding`, `/account/guardian-consent` | signed-in flows | n/a | signed-in, out of scope |
| `/`, `/pillars/*`, `/roles/*`, `/pricing`, `/scores` | v6 / features | CR-A, CR-C, CR-D | other workstream |

Redirects preserved (`next.config.ts`, untouched): `/login`, `/signin`, `/sign-in`, `/sign-up`, `/signup` to the auth pages; `/features/*`, `/for-players` to `/roles/players`, `/for-clubs` to `/pricing?tab=clubs`, `/players/*` to `/pillars/*`, `/wellbeing`, `/match-mood`, `/injury-intel` to wellness. No new routes are added by CR-E.

## Notes and findings from CR-E
- Evidence: `docs/design-v7-clean/creative-redesign/pages/*.webp` (1440 and 390, reduced motion). No horizontal overflow at 320, 390, 768, 1024, 1440, 1920 on the redesigned routes (measured with `scrollWidth > clientWidth`).
- Editorial correction: Our story said "500 Scores equal 1 pound"; corrected to 100 (RC2 decision). Not corrected here (other workstreams or out of scope): `scoresVals` in `src/components/v6/pages-logic.ts` still divides by 500 for its monthly pounds figure; the waitlist page says "500 Scores joining bonus" (kept, needs owner confirmation that the bonus exists and its value).
- Shared foundation fix: `.pub a{color:inherit}` outranked `.pub-btn`, so every anchor button lost its colour. Fixed at the end of `public.css`.
- Pre-existing, not changed: the Scout page derives matches, runs and wickets from a wallet total by fixed ratios (`src/app/scout/[token]/page.tsx`), which is not real match data. Live scorecard and Scout bodies keep their old inline styling; only the not-found states are redesigned.
- `/net-lab-replay/[ballId]`, `/analyse/replay` and the signed-in `/analyse` workspace are signed-in product and untouched. `/analyse` signed out (landing) is redesigned.
- Removed as dead code: `features/LegacyPages.tsx`, `features/ClosureShell.tsx` (nothing else imported them).
