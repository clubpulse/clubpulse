# V8.0 screen coverage matrix

Status as of this commit. "V8" means the screen uses the V8 system (`v8.css`). Nothing here is claimed as verified on a device, in Safari or Firefox, or signed in against real data.

| Area | Status | Notes |
|---|---|---|
| Shell (sidebar, bottom nav) | V8 | Earlier V8 work |
| Player Today, Progress, Schedule | V8 | Earlier V8 work |
| Academy home | V8 | Earlier V8 work |
| Analysis result | V8, wired live | `AnalysisResultView` renders in `AnalyseClient` with the real clip, behind the same low-confidence gate as the score card. Browser playback with real footage NOT yet verified |
| Net Lab review | V8 component | Live flow integration still to check |
| Coach, Parent, Club Admin home | V8 | `RolePageViewV8`; same data, links and gates |
| Wellness (all pages sharing `WellnessFrame`) | V8 frame | Cards and heading restyled; inner trend chart keeps rounded panel |
| Scores | V8 | `LaunchScoresView`; 100 Scores = GBP 1 copy unchanged |
| Community feed, pillar landing pages (Community, Analysis and others via `PillarPageView`) | V8 headings and rows | Feed cards and composer keep the phase-7 layout |
| Cricket CV (public, preview card) | Recomposed (browser-reviewed in dev preview) | Scorecard layout: identity band, large figures, two-column body. Edit form restyled only through the shared control layer |
| Profile | V8 eyebrow only | Cards keep the earlier layout |
| Coach AI | Recomposed (browser-reviewed in dev preview) | Rail with starters, transcript, composer; labelled "Coach AI" and written-by-AI notice kept. Model, prompts, history, entitlements untouched |
| Coaching marketplace | Recomposed (dev preview) | Ruled listing rows, underline filter tabs |
| Club finance, fixtures and availability, members and join, volunteers | Composition layer (dev preview) | Mastheads, tabular figures, schedule-style fixtures; same data and actions |
| Settings, notifications, inbox | Shared layer only | Squared inputs and buttons, ruled sections; no bespoke recomposition yet |
| Other authenticated routes | Shared layer only (Partially redesigned) | Primitives (Card, Button, Input, Badge) and phase heads, plates, figures, rows and buttons inherit the V8 contract. Not individually recomposed: Account forms, offer tiles, Inbox, Rewards/marketplace/gift cards, Academy subpages, Parent and Coach sub-screens, Net Lab/3D replay presentation |
| Visual ivory everyday surfaces | NOT applied | The approved `ShiftUp_App_Redesign.html` prototype was not available to Claude in this workspace; the dark navy/carbon direction was kept |
| iOS and Android (Expo source) | Implemented in source, NOT device-verified | Shared tokens (square radii), `Card` (carbon, ruled top) and `Screen` (lime rule, large condensed uppercase title) changed; flows to the 190 `radius` uses. `tsc` clean in `expo/`. No simulator or device run; see `expo/V8_DEVICE_VERIFICATION.md` |

Public site: Grassroots photos removed, Players hero fixed, four distinct Coaches tool visuals, Parents/Academy/Wellness/Community heroes recomposed behind a replaceable registry. Hero collision audit: 17 pages x 8 widths, 0 collisions (Chromium only).
