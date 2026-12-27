# Phase 1 final review (Phase 1.2)

Branch `design/shiftup-v7-phase-1`. Design commit: **`2c7fd66e`** (the commit immediately before this document; the branch tip after the documentation commit is given in the hand-off message). Starts from `cf872f76`. Not merged, not deployed, no Phase 2 work. Verified in a sandbox with Chromium only. **Nothing was verified on a physical phone, in Firefox or WebKit, or in production.**

## 1. Final colour composition

| Section | Surface |
|---|---|
| Animated introduction, navigation, hero | Original navy, existing cinematic imagery |
| How it works | Warm ivory panel |
| Four pillars | Original navy with existing pillar accents |
| Application showcase | Original navy |
| Features | Carbon with cream cards |
| Roadmap | Warm ivory (was Forest) |
| Final CTA | Original navy |
| Animated footer | Existing brand treatment, unchanged |

Forest is no longer used on the homepage and is reserved for future grassroots and community sections. No decorative gradients were added; section boundaries are hard edges separated by spacing and type. Judgement from the screenshots (`screenshots/seams/`): navy to carbon at the Features boundary is a subtle cool-to-warm dark shift and reads as a deliberate boundary, not a competing undertone; ivory roadmap sits between carbon and navy and echoes the ivory How it works panel, so the page now alternates dark, light, dark, carbon, light, dark. The roadmap status dots carry a navy ring and the progress path is navy so they remain visible on ivory.

Other Phase 1.2 changes: mobile sticky CTA now reads "Start for free" in sentence case (was `[ START FREE ]`); pricing card CTAs "Start for free"; How it works heading capped at 120px so it stays two lines at 1920.

## 2. Before and after screenshots

`screenshots/before` (parent `5c789450`) and `screenshots/after` at 320, 390, 768, 1024, 1440 and 1920 (JPEG, files named `<width>-<section>`), including `03-nav-open` at every width. Real Barlow Condensed 800 and Inter loaded in every run (local copies of the same fonts substituted for the Google fetch for review only, nothing added to the repo). No horizontal overflow at any width; no console errors. Reviewed: hierarchy, colour continuity, typography, alignment, spacing, readability, image cropping, navigation, buttons and icons, and the three role demos (Player, Coach, Parent).

Observations left as they are (existing behaviour, not regressions; the sticky CTA overlap was fixed in the closure pass, section 13); at 320px the hero microcopy row wraps to three short lines; the How it works intro paragraph keeps its original first-line indent.

## 3. Brand protection evidence

`git diff 5c789450 -- src/components/v6/v6.css` shows additive tokens and a paragraph alignment fix only; `--su-ink` (#0A1024), lime, pillar colours and all logo and public assets are unchanged (`git diff 5c789450 -- public` is empty, no logo file changed). Carbon, Ivory and Graphite are supporting surfaces; Forest is defined but unused on the homepage.

## 4. Animation verification (Chromium, automated browser with real input events)

- Animated introduction (`#loader`): present on load on desktop and at 390px, removed on its own after about 6 to 7 seconds. Same as the parent.
- Skip: Escape, Enter and the Skip intro button each removed it within 4 seconds in 12 of 12 runs (4 runs each), on both the new and the parent build. `motion.ts` and `site/motion/` are unchanged from the parent.
- Hero replay (logo click): the headline letters reset to hidden, then animate back to full opacity (samples at 120, 520, 1420, 3220 ms).
- Horizontal pillar scroll: the track translated about -575, -2874 and -4848 px at 10%, 50% and 90% of the section. Role switching (Player, Coach, Parent) changes content; phone showcase tabs present.
- Footer physics: the canvas activated and its pixels changed while settling and after a mouse drag across it.
- Reduced motion: no motion, hero fully visible, no footer physics, no running animations.
- Mobile at 390px with 4x CPU throttling and a 40-step scroll through the full page: median frame 16.7 ms, 95th percentile 133 ms, worst 717 ms, 16 frames over 100 ms of 249. This is an emulation on a sandbox CPU, indicative only; the worst frames coincide with large section jumps. Not tested on a real phone.
- Not completed: Firefox and WebKit (downloads blocked in this environment), manual hands-on session on a physical device. The older `su-loader` preloader in `site/motion` belongs to subpages and is disabled for automated browsers; it was not exercised on the homepage because the homepage uses its own `#loader`.

## 5. Accessibility results

Measured contrast: navy ink on ivory 17.1; ink at 78% on ivory 9.1; ink at 72% on ivory 7.3; white at 78% on carbon 11.6; white on navy 18.9 (all above 4.5). Earlier: Ivory 15.4, Carbon 18.8, Forest 16.1 and Graphite 14.8 pairs. Decorative hairlines on ivory are 1.5:1 and are not content.
Keyboard: focus visible on every stop (2px outline), dropdown opens on focus and closes with Escape returning focus to the trigger, mobile menu opens with `aria-expanded`. Touch targets: no interactive control on the homepage outside the footer is under 44px height at 1440 or 390 (footer links are 28px, above the 24px WCAG 2.2 minimum, below the 44px aim). Sticky CTA 145x52. All images have alt text; tablists have labels. **Gaps found, not fixed in this round:** the homepage has no `main` landmark (needs a layout-level change across public pages); role tabs do not respond to arrow keys (only Tab and Enter); screen readers were not tested. No WCAG conformance claim is made.

## 6. Shared component regression

Analysis, Academy, Wellness, Community, Players, Coaches, Parents, Scores, Pricing, Safeguarding and FAQ were captured before and after at 1440 and 390 (`screenshots/regression-*`). All return 200, have one H1, show no horizontal overflow and no page errors; the shared navigation and footer render the new labels; left-aligned body copy reads correctly. Differences are intentional copy changes only (claims removed, new nav labels). No layout, readability or navigation regression found. Regression review only; no page was redesigned. Existing copy on these pages still uses "priority fix" and similar terms (see section 8).

## 7. Factual claims reviewed in Phase 1.2

| Claim | Finding | Action |
|---|---|---|
| DBS-verified coaches | Booking checkout requires a valid DBS check (`payments/checkout.ts`); a bookable profile is DBS-gated. "Appear in search" is not verified. | Safeguarding card now says a coach needs a valid DBS check on record before they can take a booking |
| Junior wellness never shown | Not verified in source | Sentence removed; card now "Private clips" |
| Club plan pricing (from £29.99) | Club plans are labelled coming soon; price is a commercial term | Removed from homepage roadmap ("details and pricing to be confirmed"); Pricing page keeps its Coming soon label and price, flagged for the product owner |
| Scores earning tables and plan multipliers | Hard-coded marketing values; real amounts are admin-configurable | Note added: amounts are examples and can change; monthly total marked illustrative; flagged for owner |
| Community | Adults on web only, enforced in source (flags unchanged) | Conservative wording retained |
| Coach AI | Availability and entitlements unverifiable (encrypted production config) | Not claimed live; Analysis role page no longer says "Coach AI on hand" or "Net Lab early access" |
| Plan allowances (8, 20, unlimited Coach AI sessions) | Entitlement and commercial terms | Not changed; for the product owner |
| "Built for juniors first" (Safeguarding page headline) | Brand statement; Community is not open to under-18s | Not changed; flagged |

No safeguarding control, production flag, entitlement or commercial term was changed.

## 8. Editorial verification

One contextual pass over homepage, navigation, footer and demos: British English, "Coach AI", "Wicketkeeper", "Front arm", "Technical focus", "Readiness check-in" and "Start for free" are consistent; no emoji; display headlines and kickers uppercase, interface labels sentence case. Remaining editorial items outside the homepage: "priority fix" and "One clear fix" phrasing and the "Start free" label on the unrouted legacy components remain on subpages and in legacy files; `lib/ai/companion.ts` tells Coach AI that "500 Scores = £1" (see Scores). Waitlist pages mention a "500 Scores joining bonus".

## 9. Scores

`SCORES_CONVERSION_AUDIT.md` stands. `SCORES_RATE_IMPLEMENTATION_PROPOSAL.md` covers 500 Scores = £1 against alternatives, financial implications, existing commitments, migration options and regression testing. It is a proposal only; no constant, balance, gift-card price, cash-out, checkout, default, payment integration or earning rule was touched.

## 10. Production build status (corrects the Phase 1.1 report)

- The Phase 1.1 report called the build "blocked". That was wrong as a general statement. The errors (`coachChatOpen` in `api/chat/coach/route.ts`, `signatureMatches` in `api/xi/webhook/route.ts`; imported only by the route itself and `xi.webhook.test.ts`) appear when building with `next build --webpack`, which I used locally for the font workaround. The repository's CI runs `npm run build` (default builder) and passes on main (`web` check success on `0747165d`), and Vercel preview and main deployments succeed.
- Hardening branch `fix/next-route-exports` (PR #377, not merged): moves `signatureMatches` to `src/lib/xi/signature.ts` and un-exports `coachChatOpen`; no behaviour change; CI (`web`, `netlab`, `audit`, `secrets`) and the Vercel preview pass. It is optional hardening, not a prerequisite for V7.
- V7 commit `2c7fd66e`: Vercel preview deployment completed successfully (a real hosted build). Locally, V7 plus the fix builds with `next build --webpack` (453 static pages) using font substitution.
- GitHub CI on the V7 branch (draft PR #378, not for merge): `web` (full tests plus `npm run build`), `netlab`, `audit` and `secrets` checks ran against `b664db3f`; `web` and `netlab` passed. That is the build verification requested before merge approval.

## 11. Verification (final design commit)

`tsc` (web and Expo), ESLint, emoji lint and stack lint pass; full Jest 250 suites passed, 2 skipped, 2,783 tests passed.

## 12. Outstanding issues

Commercial: Scores rate and gift-card pricing decision; Club plan price and plan allowances; Scores earn tables and multipliers; "Built for juniors first" headline; Coach AI production availability and entitlements; Net Lab status.
Engineering: waitlist and `companion.ts` Scores wording; legacy unrouted components still contain superseded copy; optional PR #377.
Verification not done: Firefox, WebKit, physical devices, screen readers.

## Readiness

1. **Creative approval readiness: ready for review.** Colour composition, typography, copy and animation are complete in Chromium at six widths. Remaining judgement call for the creative owner: the carbon Features section (the sticky mobile CTA overlap was fixed in section 13).
2. **Engineering merge readiness: nearly ready.** Local checks and a Vercel preview build pass; GitHub CI (`web`, including `npm run build`) and the Vercel preview pass on the V7 branch; the two accessibility gaps above should be accepted or fixed. Merge sequence: PR #377 is independent and can merge before or after.
3. **Production deployment readiness: not ready.** Needs the commercial decisions above, owner sign-off on the unverified claims, cross-browser and physical-device checks, and a production-config confirmation of Community and Coach AI.

## 13. Phase 1 closure corrections

Made after the Phase 1.2 review, on the same branch. No gradients, logo or brand colour changes; no signature animation was removed, shortened or altered.

**Main landmark.** The homepage had no `main`. Each of the five hand-built public templates now has exactly one `<main id="main">` between the nav and the footer: homepage, pillar and role subpages, Scores and Safeguarding (Pricing and FAQ already had one). Standalone marketing pages already use `SiteChrome`, which has one. Verified in Chromium on ten routes (`/`, four pillars, `/roles/players`, `/scores`, `/pricing`, `/safeguarding`, `/faq`): exactly one `main` on each, none nested.

**Tablist keyboard support.** New `src/components/v6/tab-keys.ts`, used by every tablist on the homepage, subpages, Scores and Pricing (WAI-ARIA tabs pattern, automatic activation). Left/Right move between tabs in horizontal lists, Up/Down in the vertical "App screens" list, Home/End jump to the ends, focus wraps, and only the selected tab is in the Tab sequence (roving tabindex). Moving focus calls the tab's existing click handler, so mouse, touch and animation behaviour are unchanged. Verified in Chromium: role tabs (Right, End, wrap, Home) and app-screen tabs (Down) all select and focus correctly. Not tested with a screen reader.

**Mobile sticky CTA.** It now hides (slides away, then `visibility:hidden` so it cannot be tabbed to or tapped) while the final CTA section or the footer is within the lower 88% of the viewport (IntersectionObserver in `motion.ts`), and returns when the user scrolls back up. Bottom offset is `max(16px, env(safe-area-inset-bottom) + 8px)`. Under reduced motion the homepage motion engine does not start, so the CTA stays out of the way and nothing animates. Verified at 390x844: visible from the first screen of scroll to the point where the final CTA is 1,269px below the fold start, hidden once the final CTA is in view, hidden at the page bottom with all footer links unobscured.

**Animation performance.** Re-measured on production builds (`next build --webpack`, `next start`) of the parent commit and this commit under identical conditions: iPhone-sized viewport, 4x CPU throttle, a 14s scripted scroll of the full page, four runs each. Median frame 16.7ms in every run; p95 33.3ms in every run; maximum frame 50 to 83ms; zero frames over 100ms for both builds; long tasks (50 ms or more) 5 to 9 per run, maximum 150 to 195ms. Long tasks fall in load and hydration (0.4 to 1.3s after navigation) and the intro (one 74ms task), with a single 58ms task across the whole scroll phase. The earlier 133ms p95 and 717ms maximum were not reproduced on production builds; they came from the unoptimised development server measured earlier. Finding: there is no reliable scroll-time spike to fix, the parent and this commit are indistinguishable, and no speculative optimisation was made. Remaining cost is hydration of the large homepage template, which is a bundle-size question for a later phase and is not a Phase 1 blocker.

**Tests.** `src/__tests__/home.v7-phase-1.test.ts` now has 26 tests (was 18): one main per template and its placement on the homepage, tablist and tab wiring, sticky CTA hide logic and safe-area offset, and the key-navigation helper (wrapping, orientation, Home/End, roving tabindex).

**Verification on this commit.** `tsc --noEmit` (web and Expo), ESLint, emoji lint (1,858 files) and stack lint pass. Jest: 250 suites passed, 2 skipped; 2,791 tests passed, 2 skipped.

**Still not tested:** a physical phone, Firefox, WebKit/Safari and a screen reader (NVDA, VoiceOver, TalkBack). Chromium only. These remain outstanding before any release decision.

**Release readiness.** PR #378 stays a draft marked do not merge. PR #377 remains independent and optional; nothing here depends on it. Scores commercial work remains a separate workstream; no financial logic, balances, earning rules, gift-card prices or redemption rates were touched.

**CI on `ccb2ced5` (Phase 1 closure):** web, netlab, audit, secrets and Vercel Preview Comments all passed. PR #378 remains a draft, not merged, not deployed.
