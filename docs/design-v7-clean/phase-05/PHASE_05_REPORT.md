# SHIFTUP V7 Phase 05: Player application and shared application design system

Branch `design/shiftup-v7-clean`, from `0bd93bf2`. Not merged, not deployed. Stopped for creative review.

## 1. Public visual closure summary
- `/get-started`, `/join` and `/safeguarding/upload-consent` now use a thin `ClosureShell` (existing FeatureShell look). Copy, forms, validation, auth redirect and consent handling are unchanged. `/waitlist/[clubId]` was reviewed and left unchanged.
- `LegalPage`: heading typography and tabular "Last updated" only; legal wording untouched.
- Founder quotation stays removed. Redirected legacy routes untouched.
- Recorded for verification:
  - `src/components/features/roleSections.tsx` carries `// @ts-nocheck` (verbatim template markup so the generated `subpage.template.tsx` stays unedited). It is untyped; it needs a typed pass or an owner decision.
  - Pricing `?tab=clubs` is read only on first load (`PricingPage initialTop`); changing tabs no longer remounts the shell and does not rewrite the URL. Deep links work; sharing the current tab after switching does not.

## 2. Shared application design system (scoped)
File `src/components/home/player-app.css`, all rules under `.pa`, `.pa-identity`, `.pa-bottomnav`, `.pa-skel`, `.pa-state`. No global rewrite of existing app components.
- Tokens: navy `#0A1024` (app background), panel `#111936`, carbon `#080C1A` (media and performance panels), graphite `#1A2240` (controls, hover), ivory `#F3F0E6` (defined, not yet used), lime `#C6FF1A` (primary action, selection), rule `rgba(255,255,255,.10)`, radius 10px, ease `cubic-bezier(.2,.7,.2,1)`, 160ms interactions, 180ms panel entrance.
- Type: Barlow Condensed (via `--font-syne` stack) for display and numbers, Inter for interface, tabular numerals on every statistic. Section heads are 11px tracked capitals.
- Patterns: underline tabs (`pa-tab`), carbon lead panel, two-tile statistics, bordered list (`pa-list`, `pa-row`), date tile, chip (Going/Confirm), state panel (`pa-state`: empty, error), skeleton blocks.
- Motion: panel fade and 6px rise, tab underline slide, hover and focus states, skeleton sweep. All off under `prefers-reduced-motion` (verified: animation `none`, panel still shown). Homepage and `motion.ts` untouched.

## 3. Visual changelog
Today: weekday kicker above the title; footage-first lead panel (existing clip thumb 16:9 on mobile, left half on desktop, tile fallback when no clip); 72px Technique Mark with delta; statistics as tiles; Coach AI and Next up as panels; two columns from 1024px.
Progress: carbon Technique Mark panel, Clips analysed row, session history as a table with Date, Session and Mark columns. The plan to add a chart was dropped: the mark scale is not documented and no new measurement was invented.
Schedule: date tile (next fixture highlighted lime), opponent, time, Going/Confirm chip, same `/availability` destination; empty state "No fixtures listed yet" with one line of context.
Identity: Home greeting role label as lime capitals (applies to every role's Home greeting).
Navigation: bottom bar active indicator and focus ring; sidebar focus ring. Destinations, ordering, role and junior visibility untouched.
States: route skeleton restyled (applies to all dashboard routes that use it) with a visually hidden "Loading".

## 4. Preservation confirmation
No change to: calculations (`pickFix`, `sameKind`, delta arithmetic moved verbatim into wrappers), data reads, hrefs, tab order, `?seg=` handling, role switching, junior eligibility, parental consent, feature flags, pricing, Scores, auth, schema, APIs. `TodayPlayer` and `PlayerProgress` keep their signatures. Existing source-reading tests pass unchanged.

## 5. Test results
`tsc --noEmit`, `eslint --quiet src`, `lint:emoji` (1889 files), `lint:stack` clean. Jest: 250 suites passed, 2 skipped; 2768 tests passed, 2 skipped. Protected files (`src/components/v6`, motion, homepage) no diff against `db66339c`. Screenshots: `before/` and `after/`, 6 widths (320, 390, 768, 1024, 1440, 1920), no horizontal overflow and no console errors in either set. Recordings: `recordings/home-tabs-{desktop,mobile}.webm`; checks in `recordings/interaction-checks.json` (tab height 48px, schedule hrefs unchanged).

## 6. Limitations
- Authenticated pages and the async server components cannot be rendered; the preview renders the extracted views with invented fixtures. Real data density (long names, large numbers) is untested.
- No physical phone, Firefox, WebKit or screen reader testing. No accessibility or visual-approval claim.
- Google Fonts blocked here; Inter and Barlow Condensed were injected from local packages for captures.
- Junior audience: the same Home presentation renders; the nav shows Home, Analysis, Academy as before. No junior-specific content variants exist to capture.
- `/join` needs a signed-in user so it is not in the screenshot set. Loading and error panels are presentation specimens; no route error boundary was added.
- Footage-first could not be shown with a real clip.
- Ivory token defined but unused. Open owner decisions from earlier phases are unchanged.
