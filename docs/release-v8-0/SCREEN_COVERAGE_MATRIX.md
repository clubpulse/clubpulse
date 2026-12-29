# V8.0 screen coverage matrix

Status as of this commit. "V8" means the screen uses the V8 system (`v8.css` plus the ivory everyday layer in `v8-ivory.css`). Nothing here is claimed as verified on a device, in Safari or Firefox, or signed in against real data.

The approved prototype `ShiftUp_App_Redesign.html` is now applied: ivory everyday workspaces, navy navigation, forest training panels, carbon analysis, underline tabs, lime as a fill.

| Area | Status | Notes |
|---|---|---|
| Shell (sidebar, bottom nav, top bar) | Fully redesigned | Navy rail and phone tab bar. Desktop top bar is white on ivory. Phone top bar stays navy. |
| Player Today, Progress, Schedule | Fully redesigned | Ivory canvas, readable underline tabs, forest technical-focus panel, cleared nets photograph, Mark sparkline when 3 or more same-kind clips exist, recent analysed sessions on Today. Same modules and actions. |
| Academy home | Fully redesigned | Ivory learning workspace, Cricket IQ paper panel, ruled levels. Same progression. |
| Analysis result | Fully redesigned, carbon studio | Full-width player, phase markers on the timeline, contact still with pose overlay, comparison bars. Playback with real footage NOT verified. |
| Analysis capture, How to film | Fully redesigned | Capture workspace and filming sheet use the carbon studio. Same capture and upload flow. |
| Net Lab review | Fully redesigned, carbon studio | Scorecard, pitch map, wagon wheel. Simulation labels unchanged. |
| Coach, Parent, Club Admin home | Fully redesigned | Ivory operational workspace, vector tool icons, labelled clip placeholders, cleared photographs. Same data, links and gates. |
| Wellness (all pages sharing `WellnessFrame`) | Fully redesigned | Calm ivory readiness workspace. Paper check-in and trend. Same four ratings and scale direction. |
| Scores | V8 on ivory | `LaunchScoresView`; 100 Scores = GBP 1 copy unchanged. |
| Community feed | Fully redesigned | Editorial ivory feed, forest composer, underline scope tabs. Same post, applaud, reply, report and block actions. |
| Pillar landing pages | V8 on ivory | Shared ivory contract. |
| Cricket CV (public, preview card) | Recomposed | Scorecard layout kept. Public CV is outside the signed-in ivory shell. |
| Profile | Partially redesigned | Ivory canvas and ink controls. Cards still follow the shared layer. |
| Coach AI | Recomposed | Same model, prompts, history, entitlements. Visual ivory/carbon treatment only. |
| Coaching marketplace | Recomposed | Ruled listing rows, underline filter tabs. |
| Club finance, fixtures and availability, members and join, volunteers | Composition layer | Mastheads, tabular figures, schedule-style fixtures. |
| Rewards offers | Fully redesigned | Underline tabs, ruled offer rows, ink figures. Same costs and unlock rules. |
| Settings, notifications, inbox | Shared layer on ivory | Squared inputs and ruled sections. Not a bespoke recomposition of every control. |
| Other authenticated routes | Shared layer on ivory (Partially redesigned) | Ivory canvas, ink type, paper panels. Not every remaining route has a unique composition. |
| Visual ivory everyday surfaces | Applied | Prototype direction applied with canonical tokens: navy `#0A1024`, lime `#C6FF1A`, ivory `#F5F4EF`, carbon `#101211`, forest `#10251E`. |
| iOS and Android (Expo source) | Implemented in source, NOT device-verified | Ivory canvas, paper cards, navy header and tab bar, underline hub tabs. Main tabs remain website WebViews, so they pick up the web redesign. `tsc` clean in `expo/`. No simulator, device or OTA. |

Public site: unchanged in this pass. Homepage animation, Skip and reduced motion were not touched.

Safeguarding: Wellness and Coach AI routes received visual treatment only. Eligibility, consent and the known under-18 direct-URL gap are unchanged. Draft PRs #383 and #385 remain separate.
