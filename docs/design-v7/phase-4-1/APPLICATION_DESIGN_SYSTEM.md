# Application design system (Phase 4.1)

A small typed kit in `src/components/app/kit/` (`tokens.ts`, `kit.css`, `Tabs.tsx`, `index.tsx`). It is used first by Player Home; other pages migrate incrementally. No wholesale inline-style replacement.

## Tokens
Navy #0A1024, navy surface #121A36, lime #C6FF1A; supporting carbon #101211, ivory #F5F4EF, graphite #252925. Pillar accents are unchanged. Inter for UI, Barlow Condensed for display, tabular numerals for figures. 4px spacing steps; 6 to 8px control radius; 12px panel radius; 16px media radius; 44px minimum touch target; visible lime focus outline; transitions switch off under `prefers-reduced-motion`.

## Components
`PageHeading`, `SectionHeading`, `Panel`, `StatList` / `StatRow`, `StatusLabel` (tones: positive, attention, neutral), `ActionLink` / `ActionButton` (primary, secondary), `LoadingState`, `EmptyState`, `ErrorState`, `UnavailableState`, `MeasurementNote`, `Tabs` / `TabPanel`.

## States are different things
- Loading: work in progress. Empty: the request worked and there is nothing. Error: the request failed, shown with a retry route, never as zero. Unavailable: the feature is closed or the account is not entitled.

## Tabs behaviour
`role="tablist"`, roving tabindex, Left/Right/Home/End move focus and selection, `aria-selected`, `aria-controls`, panels labelled by their tab. Home keeps the `?seg=` URL sync.

## Not yet migrated
Analysis workspace, Academy, Wellness, Community, profile (out of scope for 4.1).
Automated tests do not establish accessibility compliance. Keyboard and screen-reader behaviour is unverified on real assistive technology.
