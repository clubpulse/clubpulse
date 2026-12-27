# Phase 2 QA report

Automated results (local):
- `tsc --noEmit` web and Expo: clean.
- ESLint `--quiet`: clean. Emoji lint: 1,865 files, none. Stack lint: pass.
- Jest `src/__tests__ src/lib src/components`: 251 suites passed, 2 skipped; 2,803 tests passed, 2 skipped (includes new `pillars.v7-phase-2.test.ts`, 12 tests, and Phase 1 home tests).
- Production build: to be run through CI. Type validation was not bypassed.

Browser checks (Chromium via Playwright, dev server): all four pages at 320, 390, 768, 1024, 1440 and 1920px: one `main`, one `h1`, no horizontal overflow, no page errors. Tab keys: ArrowRight moves and selects the next tab, page scroll unchanged, tab/panel ids linked. Reduced motion: content visible, h1 present.

Regression: role pages, homepage, pricing, Scores, safeguarding and FAQ are covered by the existing Jest suites (all passing); no source for those pages changed except the shared motion key handler. Not visually re-captured at all six widths.

Limitations: Chromium only; not tested on a physical phone, Firefox, WebKit or a screen reader. Dev-server capture sometimes failed with a transient compile error and was re-run. Community runtime availability cannot be verified. No approved footage exists yet, so the Analysis hero uses a photograph. Adult status of the `05.webp` silhouettes needs creative-owner confirmation. Motion verified by eye and reduced-motion check only; no performance re-profile.

## Closure round (after `a607c4f9`)

- Community hero changed from `05.webp` to the neutral people-free `01.webp` (floodlit nets); permanent adult photograph recorded in `MEDIA_REQUIREMENTS.md`. No other approved asset was clearly adult grassroots.
- Wellness privacy audit of public content found three residues outside the pillar page, all corrected in `site-content.ts` text only: a "Parent can view" privacy row (unrouted legacy pillar entry), "wellness sharing off" in the Parents role page, and "energy" / five-step wording in the Players role demo and steps. Data-access permissions were not touched. The Players demo still draws five-step bars; flagged for Phase 3.
- Regression review at 1440 and 390 (`screenshots-regression/`): home, players, coaches, parents, pricing, scores, safeguarding, FAQ and all four pillars each have one `main`, one `h1`, no horizontal overflow, no page errors and a visible scroll container. Home and Wellness checked with reduced motion: content visible. Tablist arrow keys verified on Analysis (earlier) with no page scroll.
- Visual review of the full pillar pages: distinct compositions (Analysis video-led dark with amber frame marks; Academy programme sheet and teal ladder; Wellness ivory with arched image and calm panels; Community flush wide image, forest editorial bands and browser demo). Judged not to need further change. Observations left as is: the Community feed demo sits left with open space on wide screens; the Wellness nav bar reads grey over the ivory hero (shared nav blur).
- Checks on the closure commit: tsc web, ESLint, emoji lint (1,886 files), Jest for the pillar and home suites pass locally; full suite and CI results are recorded on the PR.

## Remaining limitations

Cross-browser (Firefox, WebKit), physical devices and screen readers untested. Community and junior-feature availability depends on production environment configuration that was not read. Approved Analysis footage and a permanent Community photograph are outstanding. Production build runs in CI only.

## Intended merge sequence

1. Phase 1 (PR #378, branch `design/shiftup-v7-phase-1`).
2. Phase 2 PR (this branch). It is opened against the Phase 1 branch so its diff is Phase 2 only; retarget to `main` after Phase 1 merges.
