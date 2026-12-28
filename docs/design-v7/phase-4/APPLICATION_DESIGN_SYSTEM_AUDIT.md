# Application design system audit

Audit only. Sources: `src/app/globals.css`, `components/layout/app-v6.css`, `components/ui/*`, `components/app/*`, `components/pillars/primitives.tsx`, `components/public/*` (Phase 3).

## What the app uses

**Tokens (app-v6.css and globals):** background `#0A1024` (Ink), surface-1 `#111936`, surface-2 `#182349`, surface-3 `rgba(255,255,255,0.04)`, foreground `#E8EDF5`, muted `rgba(232,237,245,0.55)`, subtle `0.3`; brand lime `#C6FF1A` (with light, dim and dark variants), cream `#F0E2BE`, pink `#F8509A`, cherry `#D0112B`; pillar colours Analysis `#FBBF24`, Community `#60A5FA`, Wellness `#F472B6`, Academy `#2DD4BF`.

**Type:** Inter (body) and Barlow Condensed for headings and numbers. The Barlow variable is still named `--font-syne` (a leftover; the layout comment says so).

**Components:** `components/ui` has 9 files (Avatar, Badge, Button, Card, Disclosure, Input, Modal, Spinner, `useDialog`); `components/app` has `AppIcon` and `blocks.tsx` (page title `h1`, 34 px). `Glyph` provides vector icons.

## Measured

- About **1,335 inline `style={{` objects** across `app/(dashboard)` pages (counted by grep). Many pages hard-code colours (`#C6FF1A`, `#121A36`, `rgba(255,255,255,0.1)`) and font stacks.
- Breakpoints in `app-v6.css` and `globals.css` are mixed (768, 767, 1024, 900, 480, 959, 640); there is no single scale.
- Older pages (Academy progress) and newer ones (`PillarPageView`, Phase 2 primitives) look different.
- Public V7 (Phase 3) uses `components/public/public.css` and Phase 2 primitives, separate from app styles.

## Findings and recommendation

| ID | Sev | Finding |
|---|---|---|
| P4-80 | P1 | Inline styles and hard-coded colours make a coherent redesign expensive. Introduce shared CSS variables and a small component set before restyling pages. |
| P4-81 | P2 | Rename `--font-syne` (alias) once usage is mapped. |
| P4-82 | P2 | One breakpoint scale. |
| P4-83 | P2 | Contrast of muted text (`0.3` and `0.55` alpha) on `#0A1024` must be measured; `0.3` is likely below 4.5:1 (not measured, not rendered). |
| P4-84 | P2 | `Glyph` header comment says an emoji with no icon "is shown as the emoji itself" but the code draws a neutral dot and says "A name is never printed as text". The comment is stale and the dot hides unmapped names silently. Zero-emoji intent holds (lint:emoji passes) but fix the comment and warn in development on unmapped names. S. |

**Shared with public V7:** colour tokens, fonts, Glyph/AppIcon, focus ring, the motion language, accessible heading primitives.
**App-specific:** dense data tables and charts, camera and video controls, form and chat inputs, bottom navigation, role switchers.
**Do not copy wholesale from marketing:** large hero type, decorative gradients, scroll reveals, and long editorial sections. App screens need compact data hierarchy (ESPNcricinfo style stat order), clear task flows (Hudl style review), and development timelines (Strava style).

## Charts

Series charts in My Progress use lime `#C6FF1A` for both series; there is a `Series` component with unit and delta. Ensure text equivalents (table or summary) exist; not verified.
