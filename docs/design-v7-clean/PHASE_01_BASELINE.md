# ShiftUp V7 Performance Editorial: Phase 01 baseline

Status: inventory and evidence only. Nothing in the product has been changed.

## A. Branch and baseline
- Branch: `design/shiftup-v7-clean`, created from `origin/main`.
- Baseline commit: `0747165de6be918c7a9e9ad17a62e76e85cb80c6` ("Broadcast skin: flat editorial look, Barlow Condensed, scoreboard numbers (#376)").
- No earlier V7 branch, PR or commit has been merged, cherry-picked or deleted. The earlier branches (`design/shiftup-v7-phase-4` and the safeguarding, Net Lab and stack-check branches) are untouched on the remote.

## B. Public website (Next.js, signed out)
Marketing: `/`, `/pricing`, `/faq`, `/scores`, `/safeguarding`, `/about`, `/our-story`, `/contact`, `/get-started`, `/for-players`, `/for-clubs`, `/features/scores`, `/features/ai-coach`, `/pillars/[slug]` (analysis, academy, wellness, community), `/roles/[slug]` (the role slugs return 404 when tested as `player`; the valid slugs were not enumerated), `/players/analysis`, `/players/academy`, `/players/wellness`, `/players/community`.
Public tools and share links: `/analyse`, `/analyse/replay`, `/net-lab-replay/[ballId]`, `/live/[token]`, `/scout/[token]`, `/badge/[key]`, `/cv/[slug]`, `/join`, `/join/[token]`, `/waitlist/[clubId]`.
Account entry: `/auth/sign-in`, `/auth/sign-up`, `/auth/signup`, `/auth/login`, `/auth/reset-password`, `/auth/email-sent`, `/onboarding`, `/checkout/start`, `/account/guardian-consent`.
Legal: `/privacy`, `/terms`, `/refunds`, `/scratch-card-rules`, `/safeguarding/upload-consent`.

## C. Signed-in web application, by role
The app has four role pages (Player `/player`, Coach `/coach`, Parent `/parent`, Club Admin `/club-admin`) plus Volunteering. Tabs per role come from `src/lib/nav/hubs.ts`:
- **Player:** Home (`/dashboard`: Today, Progress), Analysis (`/technique`, `/small-group`), Community (`/community`, hidden for juniors), Wellness (`/wellness`, hidden for juniors), Academy (`/academy`, `/games`). Juniors see Home, Analysis, Academy.
- **Coach:** Students (`/form-guide`), Reviews (`/analyse`), Sessions (`/coaching`), Messages, Community. Tools: Payouts and Pricing, Qualifications, Form Guide.
- **Parent:** My Juniors (`/parent/juniors`), Progress, Messages, Community (`/parent/community`), Safety (`/parent/safety`, `/parent/concern`).
- **Club Admin:** Home, Members, Coaches, Welfare, Community, plus 41 club-admin pages under `/admin/club/*` (finance, scores rules, safeguarding, auction, raffle, noticeboard, documents and others).
- **Platform admin:** 13 pages under `/admin/*` (users, clubs, payouts, rewards, challenges, safeguarding, reports).
- **Signed-in dashboard group (124 routes in total, including the role pages above):** Academy (lessons, levels, pathways, tracks, certificates, play), Wellness (fitness, recovery, routine, skills, support), Community (feed, clubs, connections, challenges, fantasy, match, near, messages, notifications, partnerships, profile, shortages), Scores (points, marketplace, raffle, scratch cards, gift cards, leaderboard), Analysis (technique, analyse, highlights, sessions, player report, cricket CV), club tools (availability, noticeboard, team selection, opposition intel, transfer window, travel, school, sponsor a kid, club bible) and profile pages.
The full route list is reproducible with `find src/app -name page.tsx`.

## D. iOS and Android (Expo)
108 screen files under `expo/app`. Tabs: index, technique, wellness (overview, fitness, recovery, routine, skills, support), learn, community, companion, games, marketplace, wallet, messages, progress, sessions, students, clips, children, safety, welfare, shifts, club, coaches, coaching, profile. Stack screens include analyse, replay, academy (certificate, coach, junior, pathway, pathways, plan, progress), community (feed, chat, connections, nearby, notifications, partnerships, points, profile, shortages, approvals), warmup (fitness, readiness, recovery, routine, support, items), parent controls, safeguarding and queue, scratch cards, rewards, store, quiz, onboarding and auth. `expo/PARITY.md` records web parity. Expo SDK 57; fonts Barlow Condensed, Bricolage Grotesque, Syne.

## E. Existing design system
- **Colour (src/app/globals.css):** Ink `#0A1024` page, surface-1 `#111936`, surface-2 `#182349`, foreground `#E8EDF5`; Lime `#C6FF1A` primary accent (dark surfaces only), Cream `#F0E2BE`, Pink `#F8509A`, Cherry `#D0112B` (accent on light), White. Pillars: Analysis amber `#FBBF24`, Community blue `#60A5FA`, Wellness pink `#F472B6`, Academy teal `#2DD4BF`. Role colours: Coach `#F97316`, Parent `#A78BFA`, Admin `#F87171`.
- **Proposed supporting palette (not yet in the codebase):** Carbon `#101211`, Warm Ivory `#F5F4EF`, Forest `#10251E`, Graphite `#252925`.
- **Type:** Inter (body, `--font-inter`) and Barlow Condensed (headings and numbers; the variable is still named `--font-syne`).
- **Spacing and shape (v6.css):** space 4, 8, 12, 16, 24, 32; radii 12, 20, 28, pill; `--shadow-float`.
- **Motion tokens:** `--ease-out-expo cubic-bezier(.16,1,.3,1)`; durations press 150 ms, state 300 ms, entrance 500 ms, count-up 800 ms.
- **Breakpoints in use:** 640, 768, 900, 960, 1024; the marketing motion engine switches at 1060 px.
- **Components:** `src/components/ui` (Avatar, Badge, Button, Card, Disclosure, Input, Modal, Spinner); `layout` (DashboardShell, Sidebar, Navbar, BottomNav, SectionTabs); `app` (AppIcon, blocks); `icons/Glyph`; pillar pages (PillarPageView); `site` (SiteChrome, FaqAccordion, PricingView, RoleShowcase, PhoneMock); `v6` (HomeV6 and templates for nav, footer, pricing, scores, safeguarding, subpages).
- **Responsive:** marketing pages are one column under 768 px; the signed-in app uses a sidebar on desktop and a bottom bar on phones.

## F. Animation inventory
**Homepage (HomeV6, protected; not modified).** Source: `src/components/v6/motion.ts` (672 lines, a near-verbatim port of the design file `shiftup-motion-v6.js`), `v6.css`, `home.template.tsx`, `HomeV6.tsx`; gating rules in `src/components/site/motion/gates.ts`; other engine pieces in `src/components/site/motion/` (MotionEngine, preloader, reveal, smooth-scroll, footer-physics, start).
- **Libraries:** GSAP 3.15 with ScrollTrigger, `split-type` (dynamic imports), CSS keyframes. No Lottie, Framer Motion or three.js on the homepage.
- **Preloader:** once per browser session (`su-preloaded` in sessionStorage); beats 1.9 s, 0.3 s, 1.8 s, 1.2 s (about 5.5 s); hard cap 8 s; "Grassroots" (lime) and "Greatness" (white) either side of the logo symbol, then a zoom-out hands over to the live hero symbol; any click or key, or the Skip control, ends it.
- **Hero:** entrance shared by first load and replay (logo click replays); hero symbol motion.
- **Typography:** split-text reveals by characters (`back.out(2)`, 0.5 s, 0.07 s stagger) for headings and by lines (`power4.out`, 1 s) for paragraphs; draw-in rules via scaleX.
- **Scroll-driven:** lerp smooth scroll (desktop, fine pointer, 1060 px or wider, motion allowed), section scale and card stacking, horizontal heading, roadmap path draw, marquee, pillar tiles, mini app cards, shared ticker.
- **Interactive and hover:** bracket buttons, pill CTAs, FAQ hover overlay, nav hide and show on scroll, animated icons (`su-gl-float`, `beat`, `twinkle`, `ring`, `flicker`, `wiggle`, `spin`).
- **Footer:** footer physics.
- **Responsive:** smooth scroll and the horizontal scroll are desktop only; phones and tablets use native scroll and the final-state layout where needed.
- **Reduced motion:** the engine returns the final state at once (preloader removed, all reveals shown); CSS also disables keyframes (`.v6 *{animation:none;transition:none}`).
**Elsewhere:** 70 distinct `@keyframes` across the app (badges, club health score, season wrap, auth shell, form ticker, scorecard upload, performance insights, earning nudges, ball track, academy theory, home fix card, route skeletons) and Expo components `OpeningAnimation`, `LogoLoader`, `MotionIcon`, `ApplauseIcon`, `Magic`.

## G. Technical visualisations
- **Video analysis (web):** `src/components/analyse` (AnalyseClient, SessionBar, ComparisonPanel, FilmGuide, FilmTips, FilmBalls, LowerThird, PoseFigure, SkeletonBeside); pose models through `onnxruntime-web` (`src/lib/analysis`, RTMW decode, far-pipeline).
- **Ball tracking:** BallTrackClient; `src/lib/net-lab` (tracker, service, replay, contest).
- **Net Lab:** NetLabClient, NetLabDiagrams; Expo `net-lab/` (Diagrams, LowerThird, NetLab, ReplaySheet); Python service in `netlab/`; contest 3D scene under `src/components/net-lab-contest/scene3d` (three.js: world, rig, players, textures, runtime).
- **Pitch maps:** `src/components/analysis/PitchMap.tsx`.
- **3D movement:** `src/components/replay` (ReplayViewer, CricketGround3D with three.js, ClipViewToggle, ClipWorkspace, ReplayEmpty); `public/net-lab/models`, `public/net-lab/stills`.
- **Statistical charts:** dashboard cards (PerformanceInsights, CoachingInsightsCard, StreakCard, WalletSummary, PredictiveScoresWidget), club health score, season wrap, form ticker. No third-party charting library; charts are SVG and CSS drawn in-house.

## H. Visual evidence
Captured against the clean baseline on a local dev server (public pages only), Chrome, at 1440 x 900 and 390 x 844 as full-page JPEGs, in `docs/design-v7-clean/screenshots/`:
`home`, `pricing`, `faq`, `scores`, `pillar-analysis`, `safeguarding`, `about`, `for-clubs`, `sign-in`, `analyse-landing`, `players-analysis`, `get-started`, each as `-1440` and `-390`, plus `home-preloader-a` to `-e-1440` (five frames of the first-visit sequence) and `recordings/home-first-visit-1440.webm` (preloader and a scripted scroll).
Limits, stated plainly:
- The full-page captures skip the preloader (the session flag is set) and were taken after a scroll pass so scroll reveals have fired. The first-visit preloader appears only in the `home-preloader` frames and the recording; at the sampled moments two of the five frames show only the dark overlay and navigation, so the recording is the better reference.
- The small "N" badge at the bottom left of desktop frames is the Next.js dev indicator, not part of the product.
- **No authenticated screens were captured.** There is no authenticated environment, and no labelled-fixture component preview exists in the baseline. Authenticated screens (Player Home, Analysis, Academy, Wellness, Coach, Parent, Admin, Net Lab, 3D replay) are therefore not evidenced. The proposed way to cover them, subject to your approval, is an isolated preview route that renders existing components with labelled synthetic fixtures behind a development-only gate.
- Not checked: physical phones, Firefox, WebKit, screen readers; no accessibility or visual-approval claim is made.

## I. Reusable components and assets
Components as in section E, plus `src/components/home` (TodayPlayer-style cards, OneFixCard), `src/components/pillars` (AnalysisLead), `src/components/scores-admin`, `src/components/badges` (BadgeGrid), `src/components/legal`, `src/components/marketing`.
Assets: `public/brand` (horizontal and stacked logos on dark and on light, symbol on dark and on light, favicons 16 to 512, app icon 1024, Open Graph 1200 x 630); `public/site` (art, media, photos, v3); `public/net-lab` (models, stills); Expo `assets`.

## J. Feature-preservation checklist for later phases
- Logo (all `public/brand` files), lime and ink primary colours, pillar colours, Barlow Condensed and Inter, "From Grassroots to Greatness" unchanged.
- Homepage motion engine files and the preloader rules unchanged; reduced-motion behaviour retained.
- Four pillars, four role pages and their tab sets (juniors: Home, Analysis, Academy; Community and Wellness hidden for juniors, as on main today) unchanged.
- Analysis outputs unchanged: technique assessment, ball track, pitch map, 3D view, comparison, history; no change to pose models, thresholds, Net Lab algorithms or the tracker contract.
- Scores (earning, wallet, marketplace, raffle, scratch cards, gift cards), membership entitlements, pricing and payment flows unchanged.
- Safeguarding: parental consent, account lock, DBS rules, upload consent, concern reporting and the original eligibility rules unchanged; no adult-only restriction added.
- No new features, removed features, schema changes, API contract changes or permission changes.
- Copy: British English, cricket terminology, zero emojis in system-authored content (`npm run lint:emoji` passes).
- Functional concerns are recorded separately and not fixed without your approval.


## K. Authenticated-screen preview (added after creative review)
See `PREVIEW_ENVIRONMENT.md`: development-only `/dev-preview` route rendering existing components with synthetic fixtures; 54 screenshots and 2 recordings; limits listed there (server-data pages, loaded-clip states and fonts are not captured).
