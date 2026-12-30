# V7 Performance Editorial: consolidated design system

Sources: `src/app/globals.css`, `expo/constants/theme.ts`, Phase 02 to 11 reports. Presentation only; no logo, brand colour, pillar colour or role colour was changed.

## Colour
- Brand (unchanged): Ink `#0A1024`, Lime `#C6FF1A` (accent on dark surfaces only), Cream `#F0E2BE`, Pink `#F8509A`, Cherry `#D0112B` (accent on light surfaces), White.
- Surfaces: background `#0A1024`, surface-1 `#111936`, surface-2 `#182349`, text `#E8EDF5`, muted at 55 percent, subtle at 30 percent.
- Supporting V7 tokens: Carbon `#101211`, Ivory `#F5F4EF`, Forest `#10251E`, Graphite `#252925`. Hairline rules, not shadows, separate content.
- Pillars (unchanged): Analysis amber `#FBBF24`, Community blue `#60A5FA`, Wellness pink `#F472B6`, Academy teal `#2DD4BF`. Role colours unchanged.
- Rule: lime is never text on light surfaces; use Cherry or Ink.

## Typography
- Headings and numerals: Barlow Condensed (web variable `--font-syne`, native via `@expo-google-fonts`).
- Interface text: Inter (web `--font-inter`; native added in Phase 11B via `@expo-google-fonts/inter`, with fallback to the system font if loading fails).
- Tabular numerals for scores, times and money. Secondary text minimum 12 px (Phase 11A raised 9 to 11 px text across the web app; native raised to 12 pt in Phase 11B).

## Shape, spacing and controls
- Flat panels with hairline borders; corner radius 6 to 8 on cards and 12 maximum; no glows or decorative gradients on product screens.
- Touch targets at least 44 (native Android 48 token). Form fields have strengthened borders (Phase 11A).
- Status is communicated by a word plus a dot or icon, never colour alone.
- Loading, empty and error states use one shared pattern (web `.pa-state`; native `StateNotice`).

## Layout
- Six web widths checked: 320, 390, 768, 1024, 1440, 1920. Fixed navigation must not cover content (bottom clearance verified for in-flow pages).
- Native: safe-area insets, landscape insets, tab bar hides with the Android keyboard (code reading only; not run on a device).

## Motion
- Homepage animations are protected and unchanged (`src/components/v6`, byte-identical to `db66339c`; homepage screenshots at 390 and 1440 differ by 0 pixels before and after Phase 11A).
- Elsewhere motion is presentational and respects reduced motion (web emulation verified in Chromium; native uses the existing `AccessibilityInfo` handling).

## Copy
British English, accurate cricket terms, zero emojis (`npm run lint:emoji`), no prose em-dashes in system-authored copy, no invented statistics or testimonials.
