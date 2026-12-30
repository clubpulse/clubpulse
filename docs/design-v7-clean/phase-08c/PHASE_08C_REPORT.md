# Phase 08C report: club member management, finance, squads and fixtures

Branch `design/shiftup-v7-clean`, on top of `619f1b7a`. Not merged, not deployed, not pushed. Presentation only. No creative score is claimed and nothing here is a visual-approval or accessibility claim.

## What changed
A shared stylesheet `src/components/phase08c/p8c.css` (scoped to `.p8c`) gives these screens the Phase 08A treatment: a flat navy header with a role-coloured top rule and a Barlow Condensed title, Graphite figure plates with tabular numerals, ruled tables, 8 px corners, 44 px minimum targets, text labels beside every colour.

| Screen | Change |
| --- | --- |
| Club finance (`/finance`) | Page now loads data as before and hands it to a pure `FinanceView`. Income, expenses and net balance are plates that state what each figure is. The recent-entries table has stronger headings, banding, and a text "Income" or "Expense" label under each amount, so colour is not the only signal. The monthly chart has an accessible label, a text legend and larger month labels. New: a visible "could not be loaded" note when the totals fail (previously a silent dash). |
| Member management (join code, approvals; `/admin/club/join`) | Page hands its data to a pure `JoinView`. Pending members carry an amber rule and the words "Waiting for approval"; verified members read "Member". Buttons keep their handlers. |
| Fixtures and availability (`/availability`) | New `FixturesView`. The three availability choices are one segmented control with `aria-pressed` and a coloured underline for the selected one; icons removed, words kept. Team-news line has a left rule per state. |
| Squads (`/team-selection`) | New `SquadView`. Player picks are 44 px rows with a status rule and a word (Yes, Maybe, No reply, No); selected rows are filled with a lime outline. Counts, XI total and confirm button keep their logic. |

Role-specific hierarchy: the coach-toned header (orange rule) is used on squad selection; club admin pages use the red rule, as on the Phase 08A Club Admin Home.

## Not changed
Data loading, server actions, API routes, permissions, the 20% club saving, pricing, Scores, parental consent, eligibility and safeguarding code, feature flags, navigation destinations and order. No new capability. Handlers in `JoinManager`, `AvailabilityCard` and `XISelector` are untouched; only markup and classes changed.

## Files
New: `src/components/phase08c/p8c.css`, `src/components/finance/FinanceView.tsx`, `src/components/club/JoinView.tsx`, `src/components/availability/FixturesView.tsx`, `src/dev-preview/phase08c.tsx`. Edited: `FinanceChart.tsx`, `JoinManager.tsx`, `AvailabilityCard.tsx`, `XISelector.tsx`, the finance, availability, team-selection and admin club join pages, and the dev-preview registry. `src/components/availability` and the admin join page sit outside the ownership list in the brief; they are the fixtures, squads and member screens, so they were edited.

## Evidence
`docs/design-v7-clean/phase-08c/before/` and `after/`: 320, 390, 768, 1024, 1440 and 1920 px for finance (populated, empty, unavailable), join and approvals (populated, empty), fixtures (populated, empty) and squad selection (populated, empty), each folder with a `report.json`. "Before" renders the same synthetic data through the `619f1b7a` components (the old finance markup is copied into a baseline-only preview, since it was inline in the page). No horizontal overflow in any capture. The only console messages are development-server hot-reload WebSocket failures. `nav-clearance-390.txt`: the last actionable element ends at least 50 px above the fixed bottom navigation on every screen with actions (finance has none).

## Not covered
- Not captured: finance "not in a club" and fixtures "not in a club" states (previews exist, no screenshots), the add-entry form (`AddEntryForm`, admin-only), the club profile, DBS, incident, shift and volunteer screens, and the club plan and Stripe cards. They were not restyled.
- Players' progress full-page loading, empty and error states were not done; its list restyle from 08A stands.
- No interaction recordings for this phase.
- Not tested: authenticated routes with real data, physical phones, Firefox, WebKit, screen readers. Fixtures are invented and no real club or person is named.
- Behaviour was not exercised by tests beyond the existing suite; the parent runs Jest.
