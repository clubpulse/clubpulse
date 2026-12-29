# Accessibility and cross-browser report (Phase 11, Stream D)

Target: WCAG 2.2 AA. **Automated and scripted checks do not establish compliance.** Nothing here is a statement of accessibility conformance, and no manual screen-reader review was done.

## 1. What was and was not run
| Environment | Run? | Detail |
| --- | --- | --- |
| Chromium (Google Chrome, desktop and emulated mobile viewport) | Yes | Playwright, headless, `next dev --webpack`, dummy Supabase values, local font mock |
| Firefox | **No** | Playwright's Firefox is not installed (`/opt/pw-browsers/firefox-1543` missing). One install attempt failed: `cdn.playwright.dev` and `playwright.download.prss.microsoft.com` are refused by the network allowlist (HTTP 403). Not retried. |
| WebKit | **No** | Same cause (`/opt/pw-browsers/webkit-2359` missing). |
| Mobile Safari, Android Chrome (real) | **No** | No device. A Chromium window with a mobile viewport and touch emulation is not Android Chrome or Mobile Safari. |
| VoiceOver, TalkBack, NVDA | **No** | No screen reader. |
| Owner-run steps | Section 8 | |

Tools: `axe-core` (already in `node_modules`, tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`), plus scripted checks for touch-target size, small text, horizontal overflow, focus indication by real `Tab` key presses, reduced motion, and text scaling.

## 2. Scope
- 150 development-preview screens (all registered in `src/dev-preview/screens*.tsx`), loaded as the adult-player audience, each at six widths for overflow (320, 390, 768, 1024, 1440, 1920) plus 640, and at 390 for everything else. These are real components with synthetic fixtures, not live pages; they cover presentation states only.
- 16 public pages requested: `/`, `/pricing`, `/safeguarding`, `/for-players`, `/for-clubs`, `/about`, `/faq`, `/scores`, `/contact`, `/get-started`, `/auth/sign-in`, `/auth/sign-up`, `/features/scores`, `/features/ai-coach`, `/privacy`, `/terms`. The first 13 were scripted in the full pass; the last three were checked with axe only (the dev server restarted under memory pressure).
- Not covered: authenticated live pages, the Expo app, WebView contents, the dev-preview Chrome (banner and "Synthetic fixture" labels are preview furniture and excluded).

## 3. Results at a glance
| Check | Result |
| --- | --- |
| Horizontal overflow, 6 widths + 640, 150 preview screens | **None.** 0 screens overflowed. |
| Horizontal overflow, public pages at 320 to 1920 | None. |
| Text scaling (root font size 200 percent) at 390 and 1280 on 7 pages (home, pricing, sign-in, safeguarding, for-clubs, two preview screens) | No horizontal overflow. This is a root-size scale in Chromium, not a browser text-size setting or zoom; content clipping was not inspected. |
| Reflow at 320 CSS pixels | No overflow (equivalent to 400 percent zoom of 1280). |
| Keyboard focus indication (real `Tab`, public header, forms, Coach AI, redeem, community feed) | A 2 pixel lime (`#C6FF1A`) outline was present on every focused element sampled. Light-surface variants exist (`.fx-ivory`, `data-surface="light"`). |
| Reduced motion | Preview screens: 149 of 150 had running animations by default and **0 after `prefers-reduced-motion: reduce`**. Home page: 0 running animations measured in both states at load; this does not show the scroll-triggered homepage choreography, which is protected and was not inspected or altered. 6 `prefers-reduced-motion` rules are in the home page stylesheets. |
| axe, public pages | `/safeguarding` and `/about`: colour contrast only (6 nodes each). All others: none. |
| axe, preview screens | See section 4. |
| Page titles, `lang`, one `h1` | Real pages: `<html lang="en">` in `src/app/layout.tsx`; one `h1` on every scripted public page. Preview screens show 0 `h1` on 86 screens because they render components, not whole pages; not a finding. |

## 4. Findings for Stream A (not fixed by Stream D)
Severity is my judgement: High blocks a task for some users; Medium fails an AA criterion in a common place; Low is polish.

| # | Sev | WCAG | Finding | Where | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | High | 4.1.2 | Three `select` elements in the CV editor have no accessible name (axe `select-name`, critical). | `src/components/cv/CVEditForm.tsx` (preview `p9c-cv-edit`) | axe |
| 2 | Medium | 2.1.1 | Scrollable regions with no keyboard access (axe `scrollable-region-focusable`) on 13 preview screens. A keyboard user cannot scroll the Coach AI thread, the Scores history table, CV views, DBS, volunteers, club dashboard or club finance. Fix: give the scroller `tabindex="0"`, a role and an accessible name, or make its content focusable. | `.p9a-thread` (`src/components/phase09a/CoachView.tsx`, `p9a.css`); `src/components/profile/ScoresHistoryTable.tsx`; CV preview components; `src/components/club/VolunteerRoster.tsx`; club dashboard and finance | axe on `coach-ai-conversation`, `coach-ai-thinking`, `coach-ai-unavailable`, `scores-history`, `p9c-cv-populated`, `p9c-cv-hidden`, `p9c-cv-public`, `p9c-dbs`, `p9c-volunteers`, `club-dashboard`, `club-dashboard-head`, `club-dashboard-welfare`, `club-finance` |
| 3 | Medium | 1.4.3 | Step numerals on the public pages: 2.58:1 on `/safeguarding` (`#97999e` on `#f5f4ef`, 14 px bold) and 3.48:1 on `/about`. | `src/components/features/feature.css` and the step markup in `src/components/features/RolePages.tsx`, `SupportPages.tsx` (class `num` / `n`) | axe, 4 of 6 nodes each page |
| 4 | Medium | 1.4.3 | Secondary 12 px text at 0.45 or 0.55 white alpha: 3.9 to 4.4:1. Pitch map row labels (3.97), Net Lab captions (3.93), club dashboard note, chip and "Off until moderation exists" (4.2 to 4.4), Academy home status chip `#0f766e` on `#d9e5e0` (4.23). Raise to at least 0.65 alpha or a solid colour with 4.5:1. | `src/components/analysis/PitchMap.tsx`; `src/components/analyse/NetLabClient.tsx`, `BallTrackClient.tsx`; `src/components/club-dashboard/ClubDashboard.tsx`, `PillarTrendChart.tsx`; `src/components/academy/v1/AcademyHome.tsx` | axe on `pitch-map`, `net-lab`, `club-dashboard*`, `academy-home*` |
| 5 | Medium | 4.1.2 | A `progressbar` without an accessible name in the Academy lesson. | `src/components/academy/v1/TheoryClient.tsx` line 38 (other progressbars in `BallNotes.tsx` and `OnboardingFlow.tsx` are named) | axe `aria-progressbar-name`, `academy-lesson` |
| 6 | Low | 1.3.1 | Invalid list structure in the gift-card list. | `.p10c-list` (Phase 10C gift cards) | axe `list`, `p10c-gift-cards` |
| 7 | Low | 1.4.4 / readability | Text below 12 px: about 115 text nodes at 10 to 11 px across 17 preview screens beyond the fixture labels. Largest groups: Net Lab diagrams (27, SVG labels), club dashboard head (13), wellness overview chart labels (10), pose video (7), performance (7), player home and today (6 each), Academy "Today's Cricket IQ" kicker (`.p7-iq-kicker` at 11 px, `src/components/phase07/p7.css`), "of 20" SVG labels at 10 px. The brief asks for unnecessarily small secondary text to be improved. | various; `p7.css` is the clearest single fix | scripted text-node walk |
| 7b | Low | 2.5.8 / our 44 px standard | Mobile (390 px) targets under 44 px. WCAG 2.2 AA minimum is 24 by 24 CSS px, so these pass AA except where noted: Rewards tabs Offers, Cashback, Gift Cards, Redeemed 76 by 40 (`src/components/marketplace/RewardsTabs.tsx`); CV "Remove season" 25 by 26 (`CVEditForm.tsx`, close to the AA floor); community "Post options" 40 by 40; wellness "See Support" link 290 by 24 and "Change today's check-in" 42 high; inbox "Mark all as read" 42 high; coach profile checkboxes 20 by 20 (fails 2.5.8 unless the label is the target; check `coach-profile`); Net Lab diagram ball markers 20 by 20 (SVG, decorative if not interactive); club profile colour pickers 37 by 44. Public pages: header links Players, Coaches, Parents 40 high on `/pricing`, `/scores`, `/features/scores`; "Clubs" 37 by 53; `/contact` has five 13 by 13 radio or checkbox controls (below the 24 px AA floor unless their labels are included in the target); sign-in and sign-up "SHIFTUP home" 158 by 40. Pricing CTAs on `/for-players` measure 32 by 48 (width looks like a measurement artefact of a clipped element; verify). | files named | scripted bounding boxes |
| 8 | Low | 2.4.7 / 1.4.11 | Focus ring colour on light surfaces: the app default is lime `#C6FF1A`, which has about 1:1 contrast on ivory `#F5F4EF`. Marketing pages switch to ink for ivory links (`.fx .fx-ivory a:focus-visible`), but the rule covers links only; ivory **buttons and inputs** may still use lime (`feature.css` line 19, `.fx-btn`). Verify in a browser. | `src/components/features/feature.css` | code reading only; not measured |
| 9 | Low | 3.1.1 / 2.4.2 | `community-feed-empty` reported `html-has-lang` and `document-title`: probably a preview artefact (the fixture mounts outside the root layout). The real layout sets `lang="en"` and titles. Verify on the live feed page. | `src/dev-preview` | axe, once |

Non-colour status indicators: not systematically measured. Spot checks of the Phase 10 native and web status pills use a dot plus a word, not colour alone; a full sweep was not run.

## 5. Observations that are not findings
- My first focus pass reported "no indicator" for 11 screens because it compared computed styles after programmatic `focus()`. A real keyboard run showed the outline is applied on every element sampled, so those were false positives. Disabled buttons (Send, "Insufficient Scores") also appear in that list and are expected.
- 11 px "Synthetic fixture" and breadcrumb labels belong to the preview chrome and are excluded.
- Reduced-motion counts only measure Web Animations (`document.getAnimations()`), not CSS transitions or canvas and WebGL (3D replay, homepage). A reduced-motion pass over those needs a human.

## 6. Reduced motion, text size and zoom
Beyond the numbers above: the homepage animations are protected; nothing was changed. No browser-level text size or 200 percent page zoom was applied; the root-size scale is an approximation. Real zoom and the OS larger-text setting need an owner-run pass.

## 7. Cross-browser findings
None obtained. Only Chromium was available. Layout and behaviour in Firefox, Safari (macOS and iOS) and Android Chrome are **unverified**. Features to look at there: `:focus-visible`, `backdrop-filter`, `dvh` units, `env(safe-area-inset-*)`, `<input type="date">`, WebGL (3D replay, with Safari's memory limits), the homepage choreography, `prefers-reduced-motion`.

## 8. Owner-run steps (iMac, with Playwright browsers or the real browsers)
1. `npx playwright install firefox webkit` on the iMac (downloads about 150 MB from Playwright's CDN, which the workspace cannot reach) and rerun the Chromium scripts' checks with `firefox` and `webkit`. Scripts are in `/tmp/d` in the workspace and described here; ask Stream E to copy them into `phase-11/verification/scripts/` if wanted.
2. Safari on macOS and iOS (Simulator or device): home, pricing, safeguarding, sign-in, sign-up, one dev-preview screen set, 3D replay.
3. Android Chrome on a device or emulator, same pages.
4. VoiceOver (macOS and iOS) and TalkBack: sign-in form, Coach AI, Scores page, club safeguarding queue; confirm announcements for loading, error and success states.
5. Browser zoom to 200 percent and the OS larger-text setting on the pages in section 3.
6. Keyboard only: complete sign-in, add a date of birth, open the Scores history table (finding 2), and complete the CV editor (finding 1).
