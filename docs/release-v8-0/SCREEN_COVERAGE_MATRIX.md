# V8.0 screen coverage matrix

Status as of this commit. "V8" means the screen uses the V8 system (`v8.css` plus the ivory everyday layer in `v8-ivory.css`). Nothing here is claimed as verified on a device, in Safari or Firefox, or signed in against real data.

The approved prototype direction is applied: ivory everyday workspaces, navy navigation, forest training panels, carbon analysis, underline tabs, lime as a fill.

| Area | Status | Notes |
|---|---|---|
| Shell (sidebar, bottom nav, top bar) | Fully redesigned | Navy rail and phone tab bar. Desktop top bar is white on ivory. Phone top bar stays navy. |
| Player Today, Progress, Schedule | Fully redesigned | Ivory canvas, readable underline tabs, forest technical-focus panel, cleared nets photograph, Mark sparkline when 3 or more same-kind clips exist, recent analysed sessions on Today. Same modules and actions. |
| Academy home, lesson, IQ, pathways, progress, certificate | Fully redesigned | Ivory learning workspace, teal rules, paper cards. Same progression. |
| Analysis result | Fully redesigned, carbon studio | Full-width player, phase markers on the timeline, contact still with pose overlay, comparison bars. Playback with real footage NOT verified. |
| Analysis capture, How to film | Fully redesigned | Capture workspace and filming sheet use the carbon studio. Same capture and upload flow. |
| Net Lab review | Fully redesigned, carbon studio | Scorecard, pitch map, wagon wheel. Simulation labels unchanged. Native Net Lab uses the same carbon studio. |
| Coach, Parent, Club Admin home | Fully redesigned, distinct compositions | Coach: sessions and roster figures. Parent: junior consent list. Club Admin: members, approvals and operations. Same data, links and gates. |
| Wellness (all pages sharing `WellnessFrame`) | Fully redesigned | Calm ivory readiness workspace. Paper check-in and trend. Same four ratings and scale direction. |
| Scores | Fully redesigned | Forest wallet banner. 100 Scores = GBP 1. Same earn and spend rules. |
| Rewards offers, cashback, gift cards, kit discounts, unlock sheet | Fully redesigned | Paper tiles, forest figures, paper unlock sheet. Same costs and unlock rules. |
| Community feed, chat, junior hold | Fully redesigned | Editorial ivory feed, forest composer, paper chat. Same post, applaud, reply, report and block actions. |
| Pillar landing pages | V8 on ivory | Shared ivory contract. |
| Cricket CV (preview card and editor) | Recomposed | Scorecard layout kept. Editor is ivory with paper forms. Public CV is outside the signed-in ivory shell. |
| Profile, account details | Fully redesigned | Ivory canvas, paper identity plate, 100 Scores = GBP 1. |
| Inbox, onboarding, consent, guardian confirmation | Fully redesigned | Paper cards on ivory. Consent statuses stay distinct. |
| Coach AI | Recomposed | Same model, prompts, history, entitlements. Visual ivory/carbon treatment only. |
| Coaching marketplace | Recomposed | Ruled listing rows, underline filter tabs. |
| Club finance, fixtures and availability, members and join, volunteers | Composition layer | Mastheads, tabular figures, schedule-style fixtures. |
| Plan and membership | Shared layer on ivory | Paper plan cards. Same prices and payment path. |
| Other authenticated routes | Shared layer on ivory | Ivory canvas, ink type, paper panels. Not every remaining route has a unique composition. |
| Visual ivory everyday surfaces | Applied | Navy `#0A1024`, lime `#C6FF1A`, ivory `#F5F4EF`, carbon `#101211`, forest `#10251E`. |
| iOS and Android (Expo source) | Implemented in source, NOT device-verified | Ivory canvas, paper cards, navy header and tab bar. Native 3D replay now opens the website 3D view. Native Net Lab is carbon. `tsc` clean in `expo/`. No simulator, device or OTA. |

Public site: unchanged in this pass. Homepage animation, Skip and reduced motion were not touched.

Safeguarding: Wellness and Coach AI routes received visual treatment only. Eligibility, consent and the known under-18 direct-URL gap are unchanged. Draft PRs #383 and #385 remain separate.
