# Phase 3 changelog

Branch `design/shiftup-v7-phase-3`, from the Phase 3 audit branch (`c92a6352`), which builds on Phase 2. Draft PR targets `design/shiftup-v7-phase-2`.

## Added
- `src/components/public/`: `PublicShell`, `Accordion`, `wording.ts`, `prices.ts`, `public.css`, typed page components for Players, Coaches, Parents, Pricing, Scores, Safeguarding, FAQ, About, Our Story and Get Started, each with its own `copy.ts` (FAQ `data.ts`).
- `src/__tests__/public.v7-phase-3.test.ts` (claims, headings, prices, wellness statement, one h1 and main, accordion ARIA, footer).

## Changed
- Routes `/roles/[slug]`, `/pricing`, `/scores`, `/safeguarding`, `/faq`, `/about`, `/our-story`, `/get-started` now render through `PublicShell` with absolute metadata titles; routes and redirects unchanged.
- `/contact`: shared nav and footer, one main; logic untouched; unconfirmed claims removed; two need labels reworded.
- Shared footer: blanket "illustrative" line replaced by Privacy, Terms and Contact links.
- Phase 2 Wellness copy: privacy lines aligned to the approved wording (verified-short form); Phase 2 test updated. Contrast fixes: `.pl-rail-num`, navy strip behind the nav on ivory heroes. `Tabs` gained an `initial` prop. Pillar page title no longer doubles the brand suffix.
- `site-auth-entry.test.ts` updated to the new pricing implementation (same intent: server-rendered, no suspense fallback).

## Removed from public copy
Coach AI live claims, 3D, invented measurements, Scores amounts and multipliers, plan allowances and limits, Parent Pass £4.99, future junior Community access, "respond within 2 working days", "In development" status, founder pull quote (pending confirmation).

## Not changed
Prices, plan names, checkout, auth and onboarding logic, feature flags, scoring, safeguarding enforcement, permissions, legal clauses, migrations, deployment.

## Orphaned legacy files (retained, scheduled for removal with their Phase 1 tests)
`components/v6/SubpageV6.tsx`, `subpage.template.tsx`, `PagesV6.tsx`, `faq|safeguarding|scores|pricing.template.tsx`, `pages-logic.ts`; `site-content.ts` is still imported by `PricingView`, `PhoneMock`, `RoleShowcase`.

## Closure commit
- Added `../COMMERCIAL_READINESS_REGISTER.md` (includes a correction: paid access is a binary gate, not absent), `LEGACY_COMPONENTS_INVENTORY.md`, `MERGE_SEQUENCE.md`.
- Fixed landmarks and touch targets: homepage sticky call to action in a nav landmark; auth shell back link and note; footer legal links 32px.
- No changes to authentication logic, prices, payment behaviour, flags or safeguarding.
