# ShiftUp V7 design system (phase 1)

Scope: public homepage only. All tokens live in `src/components/v6/v6.css`, scoped to `.v6`. Navy remains the default canvas. Nothing here recolours the logo or any existing brand colour.

## Colour

Brand colours (unchanged): Deep navy `#0A1024` (`--su-ink`), lime `#C6FF1A`, amber `#FBBF24`, teal `#2DD4BF`, pink `#F472B6`, blue `#60A5FA`, cream `#F0E2BE`, cherry `#D0112B`, plus all existing pillar and surface tokens.

New supporting surfaces (added in phase 1):

| Token | Value | Semantic alias | Used for |
|---|---|---|---|
| `--su-carbon` | `#101211` | `--surface-sport-dark` | Features section |
| `--su-ivory` | `#F5F4EF` | `--surface-sport-light` | How it works panel |
| `--su-forest` | `#10251E` | `--surface-sport-green` | Roadmap section |
| `--su-graphite` | `#252925` | `--surface-sport-raised` | Raised panels on carbon or forest (defined, not yet used on the homepage) |

Rule: surfaces are applied per section, never as a global replacement of navy. Text on Carbon, Forest and Graphite is white or lime. Text on Ivory is navy.

## Typography

Display: Barlow Condensed (wired as `--font-syne` in `src/app/layout.tsx` by PR #376; this branch is stacked on it). Body: Inter. Both were verified in `layout.tsx` and `v6.css`.

| Role | Token | Size | Weight |
|---|---|---|---|
| Display | `--size-display-xl/l` | clamp 48 to 144px | 800 |
| Section heading | `--size-h1` / `--size-h2` | clamp 28 to 56px | 800 |
| Card heading | `--size-h3` | clamp 20 to 24px | 800 |
| Body | `--size-body` | 16px, line-height 1.5 | 400 |
| Label | | 12px, sentence case, `letter-spacing:.02em` | 600 |
| Stat | `.stat-num` | tabular, lining numerals | 800 |

Change in phase 1: all `text-transform:uppercase` removed from the homepage, nav and footer templates. Paragraph justification (`text-align:justify`) in `.v6` replaced with left alignment, because justified narrow columns produced uneven word spacing (seen in the hero at 1440px).

The How it works heading minimum size is 42px (was 56px) so "productive." fits at 320px.

## Spacing, layout, breakpoints

Existing scale kept: `--space-1..11`, 12-column grid, 1200px max, 24px gutter, section padding clamp(96, 10vw, 160). Reviewed widths: 320, 375, 390, 768, 1024, 1440, 1920.

## Shape

Cards 12px (`--radius-card`), controls and insets 8px (`--radius-ctrl`, `--radius-inset`). Signature pill buttons and the role switcher keep the full pill. Phase 1 reduced homepage radii from 20/16px to 12/8px and removed one neon glow shadow (`0 -16px 44px rgba(198,255,26,.16)` on the How band). `--shadow-float` is unchanged and unused by new work.

## Buttons and links

Primary: lime pill with navy label and arrow disc ("Start for free"). Secondary: underlined text link with arrow ("Explore ShiftUp", `data-explore`). Tertiary: "Club plans". Labels are sentence case.

## Icons

Vector only (inline SVG), 1.5 to 2px stroke, no glyphs, no emoji. `npm run lint:emoji` passes.

## Focus and interaction

Existing rules kept: 2px lime outline, 3 to 4px offset (`--focus-ring-dark/light`). Added `a[data-explore]` hover underline colour and focus outline. Hover and press states reuse `--dur-press` 150ms and `--dur-state` 300ms.

## Motion

One easing: `--ease-out-expo` cubic-bezier(.16,1,.3,1). Durations: `--dur-fast` 150ms, `--dur-base` 300ms, `--dur-slow` 500ms (aliases of the existing press, state and entrance values). `@media (prefers-reduced-motion: reduce)` disables animation and transition in `.v6`; the motion engine also skips the preloader and scroll choreography for reduced motion (`site/motion/gates.ts`).

## Phase 1.1: type rules
Uppercase is kept for display headlines, the brand statement and section kickers. Buttons, navigation, chips, form labels and body copy use sentence case. Brand colours (navy, lime, pillar colours) are unchanged; Carbon, Ivory, Forest and Graphite are supporting surfaces only. Contrast measured: Ivory 15.4, Carbon 18.8, Forest 16.1, Graphite 14.8.

## Phase 1.2: surface composition
Navy stays the dominant canvas (intro, nav, hero, pillars, showcase, final CTA). Ivory is used for How it works and the Roadmap, Carbon for Features. Forest is reserved for future grassroots and community sections and is not used on the homepage. No decorative gradients to hide colour transitions. Roadmap on ivory uses navy ink, navy progress path and ringed status dots.
