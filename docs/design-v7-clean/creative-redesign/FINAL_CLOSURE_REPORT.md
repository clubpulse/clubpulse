# V7 Creative Closure report

Continues from commit ab85307 on `preview/shiftup-v7-public-redesign`. Presentation layer only.

## Delivered
- Scout report (`/scout/[token]`) and Live scorecard (`/live/[token]`) rebuilt on the public design system (`pages/system/RecordViews.tsx`). Data fetching and calculations are unchanged. Tables become stacked label and value cards under 640px. Emoji glyphs and em-dash placeholders removed ("n/a", "Availability").
- Chart labels: `graphics/useLabelSize.ts` keeps SVG text at 12px or more at any rendered width (delivery map, scoring map, pitch map, wagon wheel, wellness trend, filming plan). Filming plan labels rewritten as two-line labels to avoid clipping. Academy pathway swaps to the HTML list below 1100px.
- Accessibility: hero heading accessible name (split text no longer read letter by letter), auth back link in a labelled nav and footer landmark, coaches list roles, pricing heading order (Plans, What clubs get).
- Editorial: brand casing standardised to SHIFTUP in public copy; no em dashes or US spellings found in public components.
- Club finance hydration fix: SVG tooltip titles now single text nodes, and month and date abbreviations are fixed so Node and browser output match (September rendered as "Sep" on the server and "Sept" in Chrome). Presentation only.

## Verified (local production build, Chromium only)
- 36 routes at 320, 390, 430, 768, 1024, 1440, 1920: no horizontal overflow, no broken images, no HTML text under 11.5px.
- Rendered SVG labels: none under 11.5px at 320, 390, 768.
- axe-core (WCAG 2 A/AA, 2.1 A/AA, best practice) at 390 and 1440: clean on the audited routes after fixes.
- Keyboard: first Tab stop is Skip to main content (auth: Back to website), visible focus on every stop checked.
- Homepage animation protected files untouched; replay check 56/56; film band checks 25/25.
- Dev preview: 158 screens by 5 roles at 1440 and 390 (1,570 checks): no overflow, no broken images, no app errors; one hydration warning on club finance, fixed and re-checked.
- Fixtures gating: 404 in a plain production build and when `VERCEL_ENV=production`; available only on `VERCEL_ENV=preview` with a `preview/` branch. Gate unit tests 8/8.
- Regression: web tsc, expo tsc, ESLint, emoji lint, stack lint clean. Jest 2,954 passed, 2 skipped, 0 failed (includes Postgres RLS test).

## Not verified
- Safari, Firefox, physical devices, screen readers.
- Authenticated flows and real Scout or Live tokens (need Supabase; local build used dummy env).
- Dev-preview screens that need a backend show their designed loading or empty states only.
