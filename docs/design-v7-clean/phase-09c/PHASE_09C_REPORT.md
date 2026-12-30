# Phase 09C report: player profiles, cricket CVs and remaining Phase 08 closure

Branch `design/shiftup-v7-clean`. Stream C of Phase 09. Presentation only, in the Phase 08A and 08C pattern.
Nothing here has been verified on a physical phone, Firefox, WebKit or with a screen reader, and no accessibility or visual-approval claim is made. Chromium only, against a dev preview with clearly labelled synthetic fixtures.

## 1. Approach

- One new scoped stylesheet, `src/components/phase09c/p9c.css`, everything under `.p9c`. No global stylesheet was touched.
- Same tokens as 08A and 08C: navy panels, Graphite plates, hairline rules, 8px corners, 44px targets, Barlow Condensed for headings and figures, Inter for interface text, tabular numerals, text status labels instead of colour alone, a reduced-motion block. Forest and Ivory are available as tokens; Forest is used for the CV identity band.
- Components were restyled by replacing inline style objects with `p9c-*` classes. Handlers, fetch calls, server actions, props, permissions, pricing copy and entitlements were not changed.
- Previews are pure presentation views fed synthetic fixtures (`src/dev-preview/phase09c.tsx`, registered through `SCREENS_09C` in `screens09c.tsx`). Every name is a placeholder and the club is "Example Cricket Club".

## 2. Cricket CV and profile changelog

Inventory of what exists: the CV card, the CV editor with Edit and Preview tabs, the public CV page `/cv/[slug]`, the dashboard `cricket-cv` page and the profile card. No new public-profile capability was added; sharing, the public toggle, the copy-link control, the three visibility toggles, and junior safeguarding are unchanged.

| Area | Change |
| --- | --- |
| `CricketCVCard` | Re-laid out as a sporting portfolio: Forest identity band with a square photo plate (initials when there is no photo), Barlow Condensed name, role chip and current club, a Graphite profile strip (batting, bowling, level, experience), then About, Career at a glance (Barlow figures), Season statistics (ruled table with tabular numerals), Clubs played for, Achievements (badges, with the rarity written out as text), Qualifications (verified shown as a text tag). Gradients and the red accent were removed. Every data point and visibility toggle that was shown before is still shown, and nothing new is derived or invented. Career totals are the same sums of season rows as before. |
| `CVTabs` | Edit and Preview are a two-segment control with `aria-pressed`, 44px targets, and no stray leading spaces in the labels. |
| `CVEditForm` | Success and error messages use the 08C note and status styles. The three visibility switches are real checkboxes with a Shown or Hidden text label (same state and handler). Copy link feedback no longer uses a tick character. The form fields themselves still use the shared `Card`, `Input` and `Button` components and were not restyled. |
| `cricket-cv` page | "View public CV" button is flat lime with dark text and a 44px target; the red outline and the link glyph were removed. |
| `cv/[slug]` page | Page background aligned to navy, the two buttons restyled, the decorative bat and ball glyphs removed from the top bar and the not-found state, the arrow removed from the sign-up link. |
| `ProfileCard` | Identity plate (initials, name, email, role tags as text, Edit link) and three Barlow figures: Lifetime earned, Sport, Display name. Same data as before. |

## 3. Remaining Phase 08 closure

Covered (restyled, with populated and empty states captured where the component has both):

- Players' progress: full-page loading, empty, unavailable and populated states (`PlayersProgressView` extracted so each state can be previewed; the original component keeps all fetching).
- Club finance add-entry form (`AddEntryForm`), with labelled fields, an Income and Expense segmented control with `aria-pressed`, and status text.
- Club profile form, DBS checks, safeguarding incidents, volunteer shifts (create form and expandable shift cards), volunteer leaderboard.
- Club plan card, Stripe Connect card (not connected and connected), subscription card (free and a paid tier), getting-started checklist, join with code, date of birth confirmation.
- The previously omitted membership states: finance "not in a club" and fixtures "not in a club" (components from 08C, now captured at all six widths).

Not covered:

- Player plan cards `src/components/plan/PlanNeeded.tsx` and `PlanOptions.tsx`. They carry pricing and entitlement copy and were left untouched on purpose.
- `ScoresPacksPanel`, `ChildrenList`, `CoachList` and `JoinManager` under `src/components/club`, which were not in the brief.
- The inner fields of `CVEditForm` (shared UI components), and the embedded single-student view of Players' progress, which gets the same states but is not captured separately.
- Whole authenticated pages. The admin and dashboard pages need a signed-in session and real data, so only the components were rendered, with synthetic fixtures. Pages that wrap these components were not changed.

## 4. Preservation confirmation

- No server action, API route, fetch URL, request body, permission check, pricing figure, tier configuration, entitlement, Scores logic, parental consent, eligibility or safeguarding rule was edited.
- No parked feature was activated. No new age restriction was introduced.
- Not edited: stream A and stream B files, `src/lib/replay`, `src/components/replay`, GVHMR documents, `MEDIA_ASSET_REGISTER.md`, `src/components/v6`, any global stylesheet, `screens.tsx`, and the 08C availability and join page edits.
- British English, no emojis (`npm run lint:emoji` passes) and no em-dashes in new interface copy.

## 5. Evidence

All under `docs/design-v7-clean/phase-09c/`:

- `before/` from commit `f06ba394` and `after/` from this work, each with six widths (320, 390, 768, 1024, 1440, 1920) per screen and a `report.json` (horizontal overflow flag and console errors per screenshot; Next.js hot reload WebSocket noise is filtered out of the after set).
- For the before set the new preview views were copied into a baseline worktree and render the original components. Players' progress before states use a stubbed `fetch` against the original component.
- `nav-clearance-390.json`: bottom navigation clearance at 390px.
- `recordings/`: add-entry form, CV Edit and Preview navigation, incident state change, players' progress expand.
- Capture notes: static captures were taken against a dev server by 127.0.0.1, where Next blocks client hydration (dev origin check), so they show server-rendered output. The recordings used localhost with CSP bypass and do hydrate. `report.json` entries for a few after screenshots (cv-empty-1440, profile-populated-1440, incidents-empty-1024, stripe-empty-320) list `Invalid or unexpected token`, which is dev-server hot-reload noise; WebSocket hot-reload errors are filtered out. The browser crashed repeatedly under memory pressure shared with other streams, so captures were retried automatically. No overflow was flagged in any after screenshot.
- Before set: 205 of 210 screenshots. The finance and fixtures "not in a club" screens are the unchanged 08C components, so their before and after show the same component; the before capture of fixtures-no-club is missing these widths: [390, 768, 1024, 1440, 1920], because the baseline server stopped under memory pressure.
- Unrenderable on their own: whole authenticated pages (admin club pages, dashboard cricket-cv and profile pages) and the Stripe and subscription network calls, which need a session or real services. Components were previewed instead. In the recordings the add-entry form was filled but not submitted.

## 6. Functional concerns (not fixed, listed separately)

1. Players' progress: the list fetch used to turn any failure into an empty list, so an error read as "No players yet". The view now distinguishes the two. This needed a small state flag in `PlayersProgress` (same request, no new endpoint), so it is the one place that is more than markup.
2. The cricket CV avatar fallback printed the literal text `cricket-bat-and-ball` (a mangled emoji replacement). Replaced with initials.
3. Several club forms ignore a non-OK response silently (incident report, shift create, Stripe connect and subscription buttons log to the console only), so a failure gives the person no message.
4. `DobConfirmList` shows a failure message through the same success-styled status line (it keeps a single message state).
5. Deleting a shift still uses the browser confirm dialog.
6. The public CV metadata description still contains an em-dash (search and share text, not interface copy).
7. The CV visibility switches used to be a styled div inside a label with no input, which did not respond to the label or the keyboard. They are now checkboxes with the same handler.

## 7. Limits

- Chromium on Linux only, one dev server, synthetic fixtures, no real accounts, no network calls to real services.
- No physical device, Firefox, WebKit, screen-reader, keyboard-only or contrast verification, and no accessibility or visual-approval claim.
- Interaction recordings show only the interactions listed; form submission was not exercised because the server actions need a real session.
- The nav clearance file records, at 390px, the last interactive element bottom against the top of the bottom navigation for eight screens; the CV card has no interactive element, so its value is null.
