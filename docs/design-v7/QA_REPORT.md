# QA report: V7 phase 1

## Commands run

| Check | Result |
|---|---|
| `npx tsc --noEmit` (web) | pass |
| `npm run lint -- --quiet` | pass |
| `npm run lint:emoji` | pass (1847 files) |
| `npm run lint:stack` | pass |
| `npx jest src/__tests__ src/lib src/components` | 249 suites passed, 2 skipped, 2,765 tests passed (run before the final one-line copy edit and the new test file) |
| `npx jest src/__tests__/home.v7-phase-1.test.ts` | 7 tests pass |
| Expo `tsc` | not run: no Expo files touched in this phase |
| `npm run build` | not run in this phase; on this branch's base it fails only at Google Fonts, which the sandbox blocks |

## Browser checks

Local `next dev` with placeholder Supabase values, headless Google Chrome via Playwright.

| Width | Page horizontal overflow | Console errors |
|---|---|---|
| 320 | none after fix (was 11px) | none |
| 375, 390, 768, 1024, 1440, 1920 | none | none |

Screenshots: `docs/design-v7/screenshots/after/` (hero at all widths; How, features, roadmap and final CTA at 1440). No "before" screenshots were captured. Section screenshots at 390 and the pillar scroller and showcase were not reviewed.

## Limits

- Google Fonts are blocked here, so screenshots show the fallback face, not Barlow Condensed. Display type was not judged.
- Not verified on a real phone or in other browsers. Keyboard order, focus visibility, contrast ratios, touch target sizes, screen reader output and reduced-motion behaviour were not tested. No WCAG 2.2 AA claim is made.
- Animation preservation was checked by keeping the hooks (test) and by the page loading, scrolling and pinning without console errors; frame timing was not measured.

## Remaining issues

1. Check-in duration still "ten seconds" on the wellness page content.
2. 500 versus 100 Scores per GBP on pricing and Scores pages.
3. Coach AI live status needs confirmation.
4. `PRIORITY FIX`-style uppercase labels may remain in other showcase screens; sweep in phase 2.
5. Other public pages still carry old copy (phase 2).
6. Source `.dc.html` and generator are not in the repo.

## Next steps

Contrast and keyboard audit with real tooling, phone testing, copy for the remaining public pages, owner decisions on the discrepancies above.

## Phase 1.1 results
tsc (web, Expo), ESLint, emoji and stack lints pass. Jest: 250 suites passed, 2 skipped, 2,779 tests. Production build blocked by pre-existing route export type errors (coach and XI webhook routes). Browser checks in Chromium only; see `PHASE_1_1_REVIEW.md` for what was and was not verified.

## Phase 1.2 results
tsc (web and Expo), ESLint, emoji and stack lints pass; Jest 250 suites passed, 2 skipped (2,783 tests). Vercel preview build for `2c7fd66e` succeeded. Chromium review at 320, 390, 768, 1024, 1440, 1920; animation, accessibility and shared-page regression results are in `PHASE_1_FINAL_REVIEW.md`. Firefox, WebKit and physical devices not tested.
