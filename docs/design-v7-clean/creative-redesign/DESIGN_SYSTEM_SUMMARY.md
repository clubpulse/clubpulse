# Public design system: API summary

Import everything from `@/components/public` (`src/components/public/index.ts`). Styles live in `src/components/public/public.css` and are scoped under `.pub` (applied by `PublicShell`). Pages that do not use `PublicShell` must wrap their content in `<div className="pub">` and import `@/components/public/public.css`.

## Shell
- `<PublicShell flush?>` server component. Skip link, fixed `PublicNav` (72px, 64px under 768px), `<main id="main">` with top padding equal to the nav height, `PublicFooter`. Pass `flush` when the first band is a hero that should sit directly under the fixed header and manage its own top padding (`padding-top: calc(var(--pub-nav-h) + 24px)`).
- A page file looks like: `export default function Page(){ return <PublicShell><Band tone="carbon">...</Band>...</PublicShell> }`. Keep `metadata` exports in the page file.
- `PublicNav` (client) and `PublicFooter` (server) are exported separately for the Home page, which renders them inside its own stage.

## Surfaces and layout
- `<Band tone="ivory|carbon|navy|forest|graphite|lime" id? pad="s|m|l|none" as? label?>` full-bleed. Sets `--band-bg --band-fg --band-muted --band-rule --band-accent --band-surface`. Use these variables for custom children (`color: var(--band-muted)`, `border-color: var(--band-rule)`). Never two navy bands in a row.
- `<Wrap wide?>` max 1280px content (1560px with `wide`), gutters 24px (16px under 768px).
- `<Grid align?>` 12 columns. Children get `className="pub-span-N pub-start-N"` from 768px; stacked below.
- Spacing: band padding is fluid (`--band-pad`).

## Type
- `<Display as size="xl|l|h2|h3">` Barlow Condensed 800. Wrap an emphasised word in `<em>`: it takes the band accent (lime on dark, ink on ivory).
- `<Eyebrow colour?>` short rule plus label (pass a pillar accent on dark bands only).
- `<Lede>` 20-24px, `<Prose>` 62ch measure, `<Caption>` 14px muted. Body text 16px mobile, 18px desktop. No justified text, no uppercase body.
- `<Stat value label kind="observed|estimated|illustrative|validated" note?>` Barlow figure with its evidence label. Never animate a number.
- `<Rule strong?>`, `<Btn href variant="primary|secondary" arrow?>` (primary lime pill, navy on Lime bands; secondary outlined with 4px corners), `<TextLink>`. Wrap several buttons in `<div className="pub-btn-row">`.
- Colours for pillars: `var(--pub-analysis|academy|wellness|community)`. On Ivory use the accent only for fills or rules, never for small text.

## Media
- `<ProductFrame shot="net-lab" device="desktop|phone" audience? alt caption? ratio? priority? />` renders `/site/product/<shot>-<audience>-<device>.webp` with the caption "Illustrative screen with synthetic data." The audience segment is looked up by `audienceFor(shot)`: `consent-list`, `junior-record`, `my-juniors`, `parent-home` are `parent`; `coach-*` is `coach`; `club-*` is `admin`; everything else is `adult-player`. Pass `audience` only to override. If the file is missing it renders a labelled placeholder, never a broken image. Phone frames are max 340px wide.
- Shot names that exist (see `public/site/product/manifest.json`): `academy-home`, `academy-lesson` (contains layout placeholder wording, avoid on public pages), `academy-states`, `ball-tracking`, `club-coaches`, `club-dashboard`, `club-finance`, `club-fixtures`, `club-home`, `club-members`, `club-squad`, `coach-home`, `community-feed`, `consent-list`, `junior-record`, `my-juniors`, `net-lab`, `net-lab-diagrams`, `parent-home`, `performance`, `pitch-map`, `player-progress`, `player-schedule`, `replay-3d`, `video-analysis`, `video-analysis-pose`, `wellness-overview`. Each exists as desktop and phone. There is no `player-home`, `player-today` or `community-closed` capture.
- `<PhotoSlot id brief ratio?>` placeholder for a photograph not yet cleared ("Photograph to be supplied"). `id` must be unique and stable; `brief` is the exact asset requirement. `grep -rn "<PhotoSlot" src` produces the missing-asset list. Never substitute stock or generated pictures.

## Graphics (`graphics/index.tsx`, original vector art, all take `className stroke accent title draw slice`)
`StumpsMark`, `Crease` (600x160), `PitchPlan` (200x600; `labels`, `children` in plan space), `Trajectory` (a `<g>` to place inside `PitchPlan`; `d`, `bounce`), `TrajectoryFigure` (PitchPlan plus a delivery path), `WagonWheel` (400x400, `children` in field space). `stroke` defaults to `currentColor`, so set `color` on a parent. Pass `draw` for the stroke-draw reveal on entering the viewport; content is visible without JS and under reduced motion. Without `title` a graphic is `aria-hidden`; with `title` it is `role="img"`.

## Motion (`motion.tsx`, client)
- `<Reveal delay? as? className?>` one-shot fade and 24px lift as the block enters the viewport; elements already on screen at load are left alone, nothing is hidden without JS or under reduced motion.
- `<Parallax amount?>` at most 8% vertical travel, 1024px and up, GSAP ScrollTrigger inside a `gsap.context` reverted on unmount.
- `<ScrollStory steps=[{label,title,body,visual}] />` sticky (not pinned) explanation: steps scroll left, matching visual stays right from 1024px; stacked below. Never captures scroll.
- `useGsapContext(setup, deps)` returns a ref; `setup({gsap, ScrollTrigger, el})` runs inside a context, only without reduced motion, and is reverted on unmount. `usePrefersReducedMotion()`.
- Rules: no animation that hides content before JS runs; no counting numbers; pinned sequences only where order matters; clean up everything on unmount.

## Page rules
British English, no emojis, no em dashes in copy, banned phrases listed in the brief. Every figure on a public page carries an evidence label. Keep every existing route, redirect, form, validation and CTA destination. Test at 320, 390, 768, 1024, 1440 and 1920 for horizontal overflow.

## Homepage hooks (Home only)
The opening animation engine (`src/components/v6/motion.ts`) is driven by data attributes: `#loader`, `[data-skip]`, `#scroll-container`, `[data-su-root]`, `[data-hero]`, `#gl` with `[data-hero-symbol]`, `[data-hero-traj]`, `[data-a-h|p|t|o|l]`. Only `src/components/public/home/` uses them. Other pages do not start that engine.
