# Phase 08A: Role workspaces and Phase 07 closure

Branch `design/shiftup-v7-clean`, baseline `6f3cf48b`. Presentation only. Nothing merged, deployed or pushed. Jest is run once by the parent for both workstreams, so no Jest result is claimed here.

## 1. Commits
Recorded in the final message and `git log` (two commits prefixed "Phase 08A:"): implementation, then evidence and report.

## 2. Coach workspace visual changelog
- Coach Home (`RolePageView`, role `coach`): meteors, beam, dot grid, glow and moving gradient headline removed; flat navy header with an orange top rule; Barlow Condensed uppercase title; role switch is an underline tab row; figures sit on Graphite plates with tabular numerals and an orange top rule; next panel has an orange left rule; list is a ruled table-style list with square badges; tool tiles have a rule in their own tint.
- My Students, Student Clips, My Sessions, Players' progress (`CoachRoster`, `CoachDashboard`, `PlayersProgress`): scoped `.p8-coach`; 8 px radii instead of 14; filters and Pending/Completed switches are joined segmented controls with 44 px targets; stat numerals in Barlow tabular; row icon plates in Graphite. Data, filters, DBS limited-access handling, handlers and destinations unchanged.
- Club coaches approvals (`CoachList`): hook only, scoped button sizing.

## 3. Parent workspace visual changelog
- Parent Home: same calm header with a violet rule. The "next" panel is the single Ivory surface (selective use).
- My Juniors: the page body is now the pure `MyJuniorsView` (page still loads data on the server and passes it in). Rows show name, relationship, link state and a labelled consent status (Consent given / Consent needed) in text, not colour alone. A row opens only when the link is verified, as before. Mobile wraps the status under the name.
- Consent presentation: `ChildrenList` consent status now prints Granted / Withdrawn / Not recorded next to each dot; the row header is keyboard operable (role button, Enter or Space, `aria-expanded`). `JuniorConsents` buttons gain `aria-pressed` and a granted marker. No handler, rule or eligibility change.

## 4. Club administrator visual changelog
- Club Home uses the same role page treatment with a red rule.
- Club dashboard (`ClubDashboard`, `ui.tsx` Panel, Kpi, Chip, TableWrap): flat header with a red rule, Barlow headings and KPI numerals (tabular), Graphite KPI plates, square chips, banded table rows, stronger table heading contrast. Shown as EXAMPLE DATA exactly as before. No feature flag or parked feature touched.

## 5. Shared role navigation
Sidebar selected row: inset lime rule, dot marker, 8 px radius (CSS only). Destinations, order, visibility, permissions and flags unchanged. Bottom nav selected state is the Phase 05 one. 390 px clearance, scrolled to the end, last actionable element versus nav top (707 px): Coach Home 668, roster 652, sessions 617, Parent Home 668, My Juniors 635, Club Home 668, club coaches 507; consent list and club dashboard have no actionable element in `main` after the last row. All clear.

## 6. Phase 07 closure
- Academy ring: `Ring` takes `sub`; the centre shows the count passed with "of N" beneath, plus the existing text "N of M lessons passed". It cannot be read as a percentage.
- Wellness: legend "average out of 5" reviewed and left, as it is accurate for 1 to 5 check-in scores; no health measure added.
- Community: the blue left rule is removed from standard cards and from rail cards (`p7.css`); kept only on `statusCardStyle` (closed notice, partner notice). Underline navigation unchanged.

## 7. Evidence
`docs/design-v7-clean/phase-08a/{before,after}` (normal states), `{before,after}-empty` (empty and loading), `{before,after}-error` (unavailable), each with six widths (320, 390, 768, 1024, 1440, 1920) and `report.json` (overflow and console errors). `before` renders the same synthetic data from a worktree of `6f3cf48b`. No horizontal overflow in any capture. Console errors: only the deliberate mocked HTTP 500 in the unavailable captures.
Recordings (`recordings/`, 1280 px, after only): roster filter and expand, consent expand, role page switch row, club dashboard.

Rendering method: real components with synthetic fixtures at `/dev-preview/*` (`src/dev-preview/phase08.tsx`). Client components that fetch (`CoachRoster`, `CoachDashboard`, `PlayersProgress`) are answered by Playwright route mocks with invented JSON; the app code is unchanged. All names are placeholders; the club is "Example Cricket Club".

## 8. Feature and eligibility preservation
No change to handlers, validation, destinations, permissions, DBS gating, junior eligibility, consent actions, link verification, calculations, feature flags (`UNDER_18_LOCK_ENABLED`, `COMMUNITY_*` untouched), auth or safeguarding. Added: text status labels, `aria-pressed`, keyboard activation on the consent row header. No new capability, metric or module.

## 9. Regression results
tsc, `eslint --quiet src`, `lint:emoji` (1912 files) and `lint:stack` clean. Jest: pending, run once by the parent.

## 10. Limitations
Not verified on physical phones, Firefox, WebKit or a screen reader; no accessibility or visual approval claimed. Authenticated screens are not rendered with real accounts: Coach Home, Parent Home and Club Home render the pure `RolePageView` with fixtures; the junior detail page is rendered from a fixture copy of its markup with the real `JuniorConsents`; Club-admin member management, finance, fixtures and squads pages were not restyled or captured (the club dashboard, coach approvals and role pages were). Players' progress was captured as the list only (opened-player comparison needs analysis data). Homepage animations untouched. Motion: only existing infrastructure; the new CSS honours `prefers-reduced-motion`.

## Asset register lines for the parent
No new fonts, images, models or third-party assets in 08A. Barlow Condensed and Inter via existing font variables.
