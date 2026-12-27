# Phase 2 audit: shared and page-specific components

Audit only. Nothing was changed. Applies to the four pillar pages (`/pillars/{analysis,academy,wellness,community}`) and, because they use the same code, the three role pages (`/roles/{players,coaches,parents}`).

## 1. How a pillar page is built

| Layer | File | Role |
|---|---|---|
| Route | `src/app/pillars/[slug]/page.tsx` | Static params for four slugs, metadata `"{badge}: {h1a} {h1b}"` and description = lede, renders `SubpageV6` |
| Client wrapper | `src/components/v6/SubpageV6.tsx` | Viewport state (`wide` >= 1060, `mobile` <= 768), tab state (`appTab`), builds the `vals` object (column spans, tabs, phone tabs), starts the motion engine |
| Template | `src/components/v6/subpage.template.tsx` (732 lines, hand-maintained, `@ts-nocheck`) | One JSX template for every pillar and role page; sections switch on `pg.isPillar`, `pg.safety`, `pg.film` |
| Content | `src/components/v6/site-content.ts` | All copy, screen blocks, phone nav, accent colour per page (the `P` object; role pages and pricing below it) |
| Page logic | `src/components/v6/pages-logic.ts` | Shared FAQ, Scores, pricing helpers |
| Motion | `src/components/v6/motion.ts` (681 lines) | Reveal system (`data-a-t/h/p/o/l`), scroll, hscroll, shader and footer physics, `initMotion(root)` |
| Chrome | `V6Nav.tsx` (96), `V6Footer.tsx` (18), `nav.template.tsx`, `footer.template.tsx` | Fixed nav (dropdowns, mobile menu) and footer with physics canvas |
| Tokens | `v6.css` (226) | `--su-ink`, `--su-carbon`, `--su-ivory`, `--su-forest`, `--su-graphite`, `--su-cream`, surfaces, pillar colours (`C` in `site-content.ts`: amber, teal, pink, blue, cream, lime) |
| Keyboard | `tab-keys.ts` | Tablist arrow-key support (new in Phase 1 closure) |

Fonts: Barlow Condensed (display) and Inter, from `src/app/layout.tsx`.

## 2. What is shared (and is the reason the pages look identical)

1. **Section order and grid.** Hero, How it works, In the app, [Safeguarding], Why it works, Every role, Final CTA. Same paddings (`clamp(80px,10vw,160px)`), 12-column grid, same heights.
2. **Hero.** Badge, H1 with an accent second line, lede, CTA pair, 4:5 photograph. Only text, photo and accent change.
3. **How it works.** Always the cream (`--su-cream`) band with three text steps. This is not the Phase 1 ivory and is the same on all four.
4. **App showcase.** One tablist, one phone mock, built from the `blk()` block vocabulary (`Title`, `Photo`, `Tiles`, `Rows`, `Bars`, `Bubbles`, `Cream`, `Post`, `Render3D`...). HUD tiles with an "Illustrative" tag.
5. **Benefits.** Four equal cards. **Roles.** Three equal cards. **CTA.** Headline plus lime pill.
6. **Navigation and footer, motion, and the lime CTA pill** are global.

## 3. What is already page-specific

- `accent` colour (dot, second H1 line, link, rings).
- Photograph and alt text.
- Copy, steps, benefits, role lines, screens.
- `film: true` (Analysis) adds the "How to film" image and the 3D render block.
- `safety: true` (Community) adds the Safeguarding section.
- `phoneNav` (Analysis only) shows a five-tab bar; other pillars show their own screen tabs (Academy: three).
- `Render3D` is a static image (`/site/media/3d-front-on.jpg`) with an overlaid 2D/3D toggle that is not interactive.

## 4. Recommended split for the page-specific designs (for the creative owner)

| Concern | Recommendation | Complexity |
|---|---|---|
| Per-pillar hero | Add `hero` variant per page (video-first for Analysis, programme-first for Academy, readiness-first for Wellness, Forest community surface) | Medium |
| Section background | Replace hard-coded cream with a per-page `surface` token (navy/carbon, ivory, forest); add ivory token usage consistently | Low |
| How it works | Make it a pluggable section: text steps, storyboard, ladder | Medium |
| App showcase | Split into a reusable `PhoneShowcase` with a typed screen model, so each pillar controls tabs, HUD and whether HUD exists; remove the HUD entirely on Analysis unless data is real | High |
| Phone navigation | Single source of truth for phone tabs (currently five on Analysis, three on Academy, per-screen on others) | Low |
| Benefits / roles | Allow different card counts and an image per card | Low |
| Motion | Keep the shared reveal engine; add page-specific signature motion only where it carries meaning (e.g. a path trace on Analysis) | Medium |
| Safeguarding | Promote to a reusable component with required age and platform fields so any page that mentions Community must show it | Low |
| Content model | Move copy from the ad-hoc `P` object to a typed schema with a `claims` list linking each claim to `PRODUCT_CLAIMS_REGISTER.md`; add a test that fails on unregistered claims | Medium |
| Template maintenance | `subpage.template.tsx` is `@ts-nocheck` generated-then-hand-edited; any new design should split it into typed components, which also fixes hydration cost | High |

## 5. Shared issues found in the audit

1. **Identical pages.** Fails the brief; fixed only by per-page hero, surface and showcase variants (section 4).
2. **Cream band.** `--su-cream` is yellower than the ivory chosen in Phase 1; the translucent nav pill looks muddy over it (see `screenshots/analysis-1440-how.jpg`).
3. **Illustrative HUD tiles** carry specific numbers on every page (km/h, metres, Scores balances, `+50`, `1,250`). None are verifiable.
4. **Phone mock accessibility.** The mock is real DOM text beside identical text in the tab list; likely read twice. Mark decorative content `aria-hidden` and verify with a screen reader.
5. **Tab semantics.** Tabs now have keyboard support, but `role="tab"` buttons do not set `aria-controls`/`tabpanel` linkage (the screens are absolutely stacked blocks with `aria-hidden`). Verify.
6. **Small type.** 12px uppercase eyebrows and tags throughout; fine as decoration, weak for essential information such as "Illustrative".
7. **`[ SEE IT IN THE APP ]`** bracket link style reads badly in assistive tech and sits oddly with sentence-case CTAs from Phase 1.
8. **Mobile.** Pillar pages have no sticky CTA; the phone mock is tall (tabs push the demo below the fold); five-tab labels are tight at 390px.
9. **Duplicate engines.** Subpages here use `v6/motion.ts`; the older `src/components/site/motion` engine and `site-data.json`, `DesignPage.tsx`, `RoleShowcase.tsx` remain in the repo (legacy, unrouted) and still contain superseded copy.
10. **Dev-only constraint.** Screenshots were captured on the development server; production bundle sizes and hydration timing for pillar pages were not measured in this audit.

## 6. Dependencies for any redesign

- Approved real footage and screenshots (no stock, no known characters, no real club names).
- Decisions in `PRODUCT_CLAIMS_REGISTER.md` marked "Decision needed".
- Scores workstream output before any Scores figure is shown on Academy.
- Safeguarding owner sign-off on any Community or junior wording.
- Tests: extend `src/__tests__/home.v7-phase-1.test.ts` pattern to the pillar pages (one `main`, tab keys, no emoji, claims register).
