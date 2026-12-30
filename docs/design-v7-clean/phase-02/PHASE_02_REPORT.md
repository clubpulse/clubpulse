# Phase 02: Homepage visual refinement

Code commit: `ef29cd85784bafeb43f2c57f2b5e636f9b106eee` on `design/shiftup-v7-clean` (from `913762af`). Evidence and this report are in the following commit. Not merged, not deployed.

## Visual change summary
Three files changed: `phase02.css` (new, 19 lines), a one-line import in `HomeV6.tsx`, and one word in `home.template.tsx`.
- **Supporting tokens** (scoped to `.v6`): Carbon #101211, Ivory #F5F4EF, Forest #10251E, Graphite #252925. Navy and lime remain dominant. Carbon is defined but not yet used; it is held for the dedicated product-presentation work.
- **03 What you get**: now an Ivory editorial section with Ink headline, Graphite label, and white cards with a hairline border and 6px corners (previously cream cards with an asymmetric 20px radius). Inner product panels use 8px corners. Pillar accent chips and colours are unchanged.
- **Final call to action**: Forest background for the grassroots close. The lime button and copy are unchanged.
- **Copy**: hero line "Every athlete has a journey" is now "Every cricketer has a journey" (accurate to the sport and the grassroots audience). All other visible homepage copy was reviewed and left as is: no unsupported statistics or promises were found, and existing "Illustrative" labels remain.
- **Left alone on purpose**: hero, preloader, "How it works" card stack, pillars horizontal track, app showcase, marquee, roadmap, footer, and the navigation bar. The nav is animated and positioned in code; no change was needed to meet the brief this phase.

The stylesheet sets only colour, border and corner radius. It sets no width, height, padding, margin, position, transform, opacity or transition. Page height is identical before and after at all six widths (320: 11938, 390: 12412, 768: 13608, 1024: 9558, 1440: 12679, 1920: 15517 px).

## Animation preservation checklist
Motion engine, gates, preloader, hero, ScrollTrigger and footer files are byte-identical to `913762af` (`git diff` shows only the three files above).
| Item | Result |
|---|---|
| Preloader implementation and timing | Code untouched; preloader plays on first visit in the recordings |
| Skip control | Visible at first load (62 x 44 px, bottom right), click removes it, hero lands at full opacity |
| Hero entrance, brand symbol, particles, animated type | Code untouched; before and after recordings at 1440 and 390 |
| ScrollTrigger / horizontal pillars | Track translated on scroll (checked at -800 px) |
| Card stacking, roadmap, product showcases, animated icons | Code untouched; recorded scroll-through |
| Footer physics | Canvas present at page bottom; not interactively tested by hand |
| Reduced motion | Hero heading at opacity 1, no preloader present, no errors |
Caveat: full-page screenshots catch pinned and scroll-driven sections mid-state, so they are for layout comparison, not for judging animation. Judge motion from the recordings.

## Feature preservation
No change to features, algorithms, API contracts, schemas, consent, safeguarding, junior eligibility, pricing, entitlements, Scores, payments, auth or backend. The copy edit changes no commercial or eligibility statement.

## Tests and limitations
- `tsc`, `eslint`, `lint:emoji`, `lint:stack`: clean. Jest (`src/__tests__ src/lib src/components`): 250 suites passed, 2 skipped; 2768 tests passed, 2 skipped. Netlab pytest not re-run (no change near it).
- Overflow check at 320, 390, 768, 1024, 1440, 1920: none, before or after. Console errors: none (fonts excluded).
- **Release check**: a production build served with `next start` returned 200 for `/` and 404 for `/dev-preview`, `/dev-preview/player-home` and `/dev-preview/replay-3d`. This build needed `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` and dummy Supabase values because Google Fonts is blocked here; that build is not a deployable artefact. A normal build here fails at font download.
- **Fonts**: the project ships no font files (next/font downloads Google Fonts at build). Captures therefore load the same open-licence Inter and Barlow Condensed files from the `@fontsource` packages, injected by the capture script only (nothing added to the repo), identically for before and after. Weights 600, 700, 800 for Barlow Condensed. Not the production font delivery path.
- Not checked: physical phone, Firefox, WebKit, screen reader. No accessibility or visual-approval claim. Footer physics and card choreography were not frame-compared; only recorded.
- The Ivory section's lower edge meets the Roadmap section hard against the card parallax; this is as before (cards already overlapped there).
