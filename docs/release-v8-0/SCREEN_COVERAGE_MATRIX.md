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
| Cricket CV | V8 header only | Edit form and preview card keep the earlier layout |
| Profile | V8 eyebrow only | Cards keep the earlier layout |
| Settings, notifications | NOT restyled | |
| Other authenticated routes (marketplace, club tools, sessions, etc.) | NOT restyled | Use earlier layouts inside the V8 shell |
| iOS and Android screens | NOT redesigned | Needs the owner's iMac build; no native claims made |

Public site: Grassroots photos removed, Players hero fixed, four distinct Coaches tool visuals, Parents/Academy/Wellness/Community heroes recomposed behind a replaceable registry. Hero collision audit: 17 pages x 8 widths, 0 collisions (Chromium only).
