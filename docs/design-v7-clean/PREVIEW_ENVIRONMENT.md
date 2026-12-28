# Authenticated-screen preview environment (development only)

## What it is
A development-only route, `/dev-preview`, that renders EXISTING application components with clearly labelled synthetic fixtures, for creative inspection only. Every page carries a banner: "Development preview. Existing components, synthetic fixtures. Not real data. Not available in production."

- Route: `src/app/dev-preview/` (layout, index, `[screen]`). Support code: `src/dev-preview/` (fixtures, screen registry, client wrappers, navigation chrome).
- Production guard: the route layout calls `notFound()` when `NODE_ENV` is `production` or `VERCEL_ENV` is `production`. Test `src/__tests__/dev-preview.guard.test.ts` checks both cases and that nothing outside the preview folders imports it. A production `next build` and a request against it were NOT run in this session.
- No new project, database, auth system or backend. No Supabase call is made by any preview page. No production component, permission, consent or safeguarding file was modified.
- Usage: `npm run dev`, then `/dev-preview` (index) or `/dev-preview/<screen>?who=<audience>`. Audiences: adult-player, junior-player, coach, parent, admin.

## Navigation states
Real `Sidebar`, `Navbar`, `SectionTabs` and `BottomNav` are given an audience built with the existing `buildAudience`. Eligibility is whatever the original code does: the junior audience shows Home, Analysis and Academy; the adult player shows Community and Wellness as well. No eligibility rule was added or changed.

## Component inventory and mapping (screen to real component)
| Preview screen | Priority | Real components rendered | State |
|---|---|---|---|
| player-home | 1 | HomeTabs, OneFixCard, StreakCard, PlayerSchedule | populated |
| player-home-empty | 1 | PlayerSchedule | empty |
| video-analysis | 1 | AnalyseClient | empty (no clip) |
| video-analysis-pose | 1 | PoseFigure, ComparisonPanel (real metric definitions) | populated |
| ball-tracking | 1 | BallTrackClient | empty (no clip) |
| pitch-map | 1 | analysis/PitchMap (canvas) | populated, animated |
| net-lab | 1 | NetLabClient | empty (no session) |
| net-lab-diagrams | 1 | NetLabDiagrams PitchMap, WagonWheel | populated (six invented balls) |
| replay-3d | 1 | ReplayViewer, CricketGround3D (three.js) | populated, playable |
| replay-3d-empty | 1 | ReplayEmpty | empty |
| performance | 1 | StreakCard, ComparisonPanel | populated |
| nav-only | 2/3 | Sidebar, Navbar, SectionTabs, BottomNav, ListRow, PageTitle | all five audiences |

## Not renderable without changing production code (limitations)
These are async server components that read Supabase themselves, or pages gated by `requireUser`. Rendering them unmodified needs a database and session, which this task forbids. They are NOT covered by this archive and remain for the authenticated acceptance step:
- TodayPlayer, PlayerProgress, PerformanceInsights, CoachingInsightsCard (own data loads); the Today and Progress content therefore appears only through OneFixCard/StreakCard fixtures.
- Priority 2 and 3 pages: Academy, Wellness, Community, Coach AI, Coach, Parent and Club administration dashboards, Scores, Profiles and settings. Only their navigation chrome is captured. No invented HTML stand-ins were made.
- Loading states of server pages; only empty and populated states of client components are shown.
- Loaded-clip states of AnalyseClient, BallTrackClient and NetLabClient: they need a video file and the on-device pose models, so only their entry states are captured. Real skeleton overlays, ball tracking on video and video playback are therefore NOT captured; PoseFigure, PitchMap and WagonWheel show the same drawing code with invented numbers.

## Fidelity limits
- Google Fonts are blocked in this workspace, so Inter and Barlow Condensed fell back to system fonts in every screenshot. Type in these images is not representative.
- 3D replay used software WebGL (SwiftShader); frame rate and lighting may differ on a real device. The figure is flat (no depth), as the app itself draws it when depth readings are absent.
- Fixture data is invented; scores, angles and balls say nothing about real players. Not checked on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim is made.
- Several nav icons render blank in the first frame of some captures (icon glyphs load lazily).

## Evidence
- `preview-screenshots/`: 54 JPEGs, `<screen>__<audience>__<1440|390>.jpg`.
- `preview-recordings/`: `replay-3d-play.webm` (Play pressed, 3D batter replay), `pitch-map-trajectory.webm` (canvas pitch map and trajectory).

## Phase 05 additions

Screens: `player-home` (tabs), `player-today`, `player-today-empty`, `player-progress`, `player-progress-empty`, `player-schedule`, `player-states` (`?who=adult-player` or `junior-player`).
`TodayPlayer` and `PlayerProgress` read the database on the server, so their presentation was split into `TodayView` and `ProgressView`, which take every figure as a prop; the data wrappers pass the same values as before. The preview renders those real views with invented fixtures and a visible "Illustrative fixture data" note on Progress. The error panel in `player-states` shows wording only and is not wired to a route (no route error boundary exists in the dashboard group; none was added). Authenticated screens are still not renderable; auth was not weakened.
