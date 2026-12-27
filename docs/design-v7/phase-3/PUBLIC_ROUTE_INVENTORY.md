# Public route inventory

Audit date 27 December 2026, branch `design/shiftup-v7-phase-3-audit` (from Phase 2 closure `760c5227`). Sources: `src/app`, `next.config.ts` redirects, `src/proxy.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`. Screenshots: `screenshots/{name}-{1440|390}.jpg`.

## A. Actively routed marketing pages (in the sitemap)

| Route | Renders | Nav system | `main` | Screenshot | Audit |
|---|---|---|---|---|---|
| `/` | `HomeV6` (Phase 1) | V6 | 1 | home | Phase 1 |
| `/pillars/analysis`, `/academy`, `/wellness`, `/community` | `src/components/pillars/*` (Phase 2) | V6 | 1 | see phase-2 | Phase 2 |
| `/roles/players`, `/roles/coaches`, `/roles/parents` | `SubpageV6` + `site-content.ts` `P` | V6 | 1 | players, coaches, parents | PLAYERS/COACHES/PARENTS |
| `/pricing` (`?tab=clubs`) | `PricingV6` + `pricing.template.tsx` | V6 | 1 | pricing, pricing-clubs | PRICING |
| `/scores` | `ScoresV6` + `scores.template.tsx` | V6 | 1 | scores | SCORES |
| `/safeguarding` | `SafeguardingV6` | V6 | 1 | safeguarding | SAFEGUARDING |
| `/faq` | `FaqV6` | V6 | 1 | faq | FAQ |
| `/about`, `/our-story` | `MarketingNav` + `MarketingFooter` | Legacy | **0** | about, our-story | OTHER |
| `/contact` | same, with enquiry form | Legacy | **0** | contact | OTHER |
| `/get-started` | same | Legacy | 1 | get-started | OTHER |
| `/privacy`, `/terms`, `/refunds`, `/scratch-card-rules` | `LegalPage` | Legal shell | 1 | privacy, terms, refunds, scratch-card-rules | OTHER |

## B. Public entry points not in the sitemap

`/auth/sign-up`, `/auth/sign-in`, `/auth/reset-password`, `/auth/email-sent` (`AuthShell`); `/join` (redirects signed-out users to sign-up with `next=/join`), `/join/[token]` (club invite); `/waitlist/[clubId]` (club waiting list form); `/account/guardian-consent`, `/safeguarding/upload-consent` (consent flows); `/checkout/start`; `/analyse` and `/analyse/replay` (app, signed in); `/onboarding` (protected).

Token or share pages, disallowed in `robots.txt`: `/live/[token]`, `/scout/[token]`, `/cv/[slug]`; also `/badge/[key]`, `/net-lab-replay/[ballId]`.

Duplicate auth routes exist: `/auth/login`, `/auth/sign-in`, `/auth/signup`, `/auth/sign-up`; `next.config.ts` also redirects `/login`, `/signin`, `/signup`, `/sign-in`, `/sign-up`.

## C. Legacy or unreachable page components (redirected, still in the tree)

These pages exist as source but `next.config.ts` redirects (308) their routes, so users never see them.

| Source | Redirected to | Note |
|---|---|---|
| `src/app/for-players/page.tsx` | `/roles/players` | old marketing page, 66 lines |
| `src/app/for-clubs/page.tsx` | `/pricing?tab=clubs` | 121 lines |
| `src/app/features/scores/page.tsx` | `/scores` | 266 lines, contains older Scores copy |
| `src/app/features/ai-coach/page.tsx` | `/pillars/analysis` | 309 lines, Coach AI claims |
| `src/app/players/{analysis,academy,wellness,community}/page.tsx` | `/pillars/*` | use `marketing/PillarPage` |
| `src/components/marketing/{PillarPage,Pillars,MarketingNav,MarketingFooter}` | | `MarketingNav` and `MarketingFooter` are still live on A-rows marked Legacy |
| Legacy `pillar` entries `analysis`, `academy`, `wellness`, `community` in `site-content.ts` `P` | | no longer rendered after Phase 2; still carry unverified copy (for example `Respect and Reply`, parent approval toggle) |

Recommendation: delete or archive section C after Phase 3 so stale claims cannot be reintroduced. Not done in this audit round.

## D. Observations

- Two navigation and footer systems are live (V6 and `MarketingNav`); the legacy pages say "Start free", V6 says "Start for free".
- `/about`, `/our-story` and `/contact` have no `main` landmark.
- Every screenshot page returned 200, one `h1`, no `img` without `alt`, and no horizontal overflow at 1440 or 390.
