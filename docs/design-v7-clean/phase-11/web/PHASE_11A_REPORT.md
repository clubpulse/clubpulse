# Phase 11A: web visual and editorial consistency (Stream A)

Branch `design/shiftup-v7-clean`, from `3c780950`. Not merged, deployed or published. No spend.

## Commits
- `27fbd9d1` remove prose em-dashes from system-authored web copy (67 files in `src/app`, `src/components`)
- `1e1de799` raise inline and CSS secondary text of 9 to 11 px to 12 px (125 files plus phase CSS), stronger form-field borders
- `21762d9d` kit discounts presentational view, preview fixtures, contrast fixes
- this commit: JoinManager failure messages styled as errors (`role="alert"`, `data-kind="err"`), evidence, scripts, media register note

## Defects found and fixed
- White text on lime in the kit reward Redeem button (now dark navy); disabled text raised to 0.72 opacity.
- JoinManager showed every message, including failures such as "Only a club admin can make a join code.", in success green. Failures now render as errors. Presentation only; same fetch URL and handlers.
- Grey `#6b7280` text on dark surfaces in CV edit, notice card and public CV page, raised to `#B6BDCB`; ball-tracking hint opacity 0.45 to 0.72.
- Form fields in `.app-v6 main` and the shared `Input` had weak borders; raised to about 0.42 to 0.45 white.

## Evidence (`docs/design-v7-clean/phase-11/web/`)
- `before/` and `after/`: kit (populated, short, empty), join code (present, absent, error), join members (and error), join view (and empty), offer unlock (working, error, offline), redemption (working, error), at 320, 390, 768, 1024, 1440, 1920. After set: 90 images, no horizontal overflow (`after/report.json`).
- `homepage/`: before and after at 390 and 1440, reduced motion, 11 s wait: 0 differing pixels.
- `recordings/kit-offer-join-error-states-390.webm`.
- `scripts/`: capture and contrast scripts.

## Homepage protection
`git diff db66339c HEAD -- src/components/v6` is empty. No commit touched `src/components/site/**`. PricingView was excluded from the font-size codemod.

## Dev-preview exclusion
`src/app/dev-preview/layout.tsx` calls `notFound()` when `NODE_ENV` or `VERCEL_ENV` is `production`. Not tested against a real production build in this stream.

## Test changes
None.

## Checks run
tsc, ESLint, `lint:emoji`, targeted Jest: clean at last run. Full Jest is run by the lead.

## Known gaps (stated plainly)
- Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim; the contrast scan is a heuristic over 158 preview screens at 390 px, not WCAG compliance.
- One remaining scan finding: academy home "Batting" label at 4.23:1, not changed.
- Kit-discounts Redeem server-action error state not captured; offer and redeem submit states use mocked routes with the real components.
- The font-size raise skipped SVG text, the phone mock and PricingView. Em-dashes remain in metadata titles, data placeholders and select options.
- The field-border rule uses `!important`; inputs deliberately transparent-bordered inline are excluded, but an unusual case may gain a visible border.
- Media: no media added. Provenance of the Net Lab stills and brand icons is unrecorded (see register section I).
