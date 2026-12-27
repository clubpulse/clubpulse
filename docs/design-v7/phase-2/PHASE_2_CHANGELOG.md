# Phase 2 changelog

Branch `design/shiftup-v7-phase-2` (from Phase 1 closure `d2a6b8b1` and audit `b9f4e7c2`). Not merged, not deployed.

Architecture: `/pillars/[slug]` no longer renders `SubpageV6`. Each pillar has its own typed copy module and server-component composition under `src/components/pillars/`, sharing `PillarShell` (nav, footer, `initMotion`, one `main`), `primitives.tsx`, an ARIA-linked `Tabs`, and a stroke icon set. Role pages still use `SubpageV6` and are untouched.

Other changes: `motion.ts` smooth-scroll key handler ignores keys from inside `[role="tablist"]` and already-handled events, so tab arrow keys no longer scroll the page. Exact copy, factual corrections and sources: see the four specifications and `PRODUCT_CLAIMS_REGISTER.md`.

Before screenshots: `screenshots/` (audit). After screenshots: `screenshots-after/` (full page at 390 and 1440 for each pillar).
Spec headings, ledes, CTAs, process steps and metadata are implemented exactly as supplied.
