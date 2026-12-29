# ShiftUp V7 public website: creative direction and shared design system

Branch `preview/shiftup-v7-public-redesign` (baseline RC2 `9a6b2f91`). This is the contract between workstreams. Every public page follows it. Consistency comes from this system, not from one template.

## Why the previous redesign looked unchanged
The public site is rendered by the v6 template engine (`src/components/v6/*.template.tsx`, `site-content.ts`). Previous work restyled the signed-in app and changed copy only; the public pages kept the v6 composition: all-navy canvas, small rounded cards, a four-step list, phone mock-up. This redesign replaces the composition of every public page. Colour, border and spacing changes alone do not count.

## Principles
1. Cricket first: crease, stumps, pitch plan, wagon wheel and trajectory geometry are the graphic language. Large original vector line art, not stock icons.
2. Product first: real product screens (captured from the existing components with synthetic fixtures) are the hero visuals, shown large, labelled illustrative.
3. Rhythm: sections alternate Ivory, Carbon, Navy, Forest and Lime surfaces. Never two navy sections in a row. Navy and lime stay the identity.
4. Editorial hierarchy: oversized Barlow Condensed headlines, Inter body at 18px minimum on desktop (16 on mobile), numerals in Barlow. No justified text, no uppercase body, no decorative numbering.
5. Flat and structured: full-bleed bands, hairline rules, hard edges (radius 0 to 4px on content, 999px only on primary buttons). No glass, no glows, no floating cards, no three-identical-cards grids.
6. Honest data: every statistic or measurement on a public page is labelled Observed, Estimated, Illustrative or Validated. Nothing counts up.
7. No photography is invented. Photographs are `PhotoSlot` placeholders (designed Carbon frame with crease line art and the caption "Photograph to be supplied") until cleared assets exist. Existing `public/site/photos/*` are unverified and are not used as heroes.

## Tokens (scoped under `.pub`, defined in `src/components/public/public.css`)
```
--pub-navy:#0A1024  --pub-lime:#C6FF1A  --pub-carbon:#101211  --pub-ivory:#F5F4EF  --pub-forest:#10251E  --pub-graphite:#252925
--pub-ink-on-ivory:#101211   --pub-muted-on-ivory:#4A4F4A   --pub-muted-on-dark:rgba(245,244,239,.72)
pillars (existing): analysis #FBBF24, academy #2DD4BF, wellness #F472B6, community #60A5FA
fonts: display var(--font-syne) = Barlow Condensed; body var(--font-inter) = Inter
scale (clamp): display-xl 88-200px/0.9, display-l 56-120/0.92, h2 36-64/1, h3 24-32/1.1, lede 20-24/1.45, body 16-18/1.6, label 12-13 Inter 600 tracking .08em, data 48-96 Barlow
grid: 12 columns, 1440 max content 1280, gutters 24 (16 mobile); text measure 62ch
breakpoints tested: 320 390 768 1024 1440 1920
```
Contrast: ink on ivory and ivory on carbon or forest pass 4.5:1; lime is used for fills and large display on dark, never as small text on ivory.

## Shared components (`src/components/public/`, all new; owned by workstream A until released)
- `PublicShell` (server): skip link, `PublicNav`, `<main id="main">`, `PublicFooter`. Replaces `SiteChrome`/`V6Nav`/`V6Footer` on every public route. Keeps every existing nav destination, the Sign in and Start free actions, the HERO_REPLAY_EVENT dispatch on Home and logo clicks, accessible dropdowns, mobile sheet.
- `Band` `{tone:'ivory'|'carbon'|'navy'|'forest'|'graphite'|'lime', id?, pad?:'s'|'m'|'l', children}`: full-bleed section wrapper setting surface and text tokens.
- `Wrap` `{wide?:boolean}` container; `Cols` helpers (`.pub-grid`, `.pub-span-N`).
- `Display`, `Eyebrow`, `Lede`, `Prose`, `Caption`, `Stat` (value, label, kind: observed|estimated|illustrative|validated), `Rule`.
- `ProductFrame` `{shot:string, alt, caption, device:'desktop'|'phone', synthetic:true}` renders a captured product image from `public/site/product/*` with the "Illustrative, synthetic data" caption.
- `PhotoSlot` `{id, ratio, brief}` placeholder, registers requirements for the asset list.
- `Reveal`, `Parallax`, `ScrollStory`: GSAP wrappers (see motion rules). All are no-ops under reduced motion and never hide content before JS runs.
- `Btn` (primary lime pill, secondary outline), `TextLink`.
- Cricket graphics in `src/components/public/graphics/`: `Crease`, `PitchPlan`, `WagonWheel`, `Trajectory` (stroke-draw reveal), `StumpsMark`.

## Motion system (GSAP + ScrollTrigger already in the repo; no new dependencies)
- Reveal: opacity 0 to 1 and translateY 24 to 0, 0.7s `power3.out`, once per element, only where the CSS fallback is visible by default (progressive enhancement: content visible without JS).
- Image movement: clip-path wipes and at most 8% parallax, desktop only.
- Diagram reveals: `stroke-dashoffset` draw of trajectories, sequential panel entry for comparisons.
- Product transitions: crossfade or clip between captured states; no fake live data.
- Pinned scroll stories only where they explain a sequence (Home how-it-works, Analysis workflow). Each releases scroll fully and never traps it.
- Every animation is created inside a `gsap.context` and killed on unmount; ScrollTrigger refresh is debounced. Reduced motion: everything in final state, no pin, no smooth scroll.
- Homepage signature: preloader, hero symbol and the existing choreography remain driven by `src/components/v6/motion.ts`. Only authorised change: replay on every legitimate entry (see `HOME_ANIMATION_REPLAY.md`).

## Page compositions (each one different)
- Home: Carbon hero, original opening animation, hero recomposed asymmetrically around the symbol with a large editorial headline; Ivory "How ShiftUp works" pinned five-stage product story using real captures; four pillars as four distinct compositions; grassroots editorial band (Forest + PhotoSlot); technical credibility band with the four data labels; honest availability table (Available now / Planned) on Ivory; Lime closing CTA; footer.
- Analysis (flagship): Carbon video-first hero with PitchPlan trajectory reveal; filming process; analysis interface large; technique assessment; session comparison; coach and player workflows. Carbon dominant with Ivory interludes.
- Academy: Ivory coaching-manual layout, large technique typography, pathway progression diagram, lesson and drill captures.
- Wellness: warm Ivory with pink accent, check-in and trend captures labelled illustrative, junior consent notice, restrained motion.
- Community: Forest and navy, club-culture typography, eligibility, moderation and safeguarding explained plainly, no junior functionality shown as available.
- Players, Coaches, Parents: role journeys (journey spine on the left, product on the right for Players; operations board for Coaches; trust-first long-form for Parents).
- Pricing, Scores, Safeguarding, FAQ, About, Our story, Contact, Support, Get started, auth, join, legal, upload consent, CV: system pages on the same shell with their own compositions; all behaviour preserved.

## Rules that must not be broken
No emojis. British English. No invented testimonials, statistics, partnerships, quotes, measurements. No banned marketing phrases (see brief section 19). Plans, prices, billing options, CTAs, legal text and safeguarding meaning unchanged. Signed-in app untouched. Fixture routes stay 404 on production.
