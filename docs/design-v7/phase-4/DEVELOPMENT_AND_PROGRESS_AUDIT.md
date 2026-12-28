# Development and progress audit

Audit only. Routes: `/development`, `/coaching-history` (titled "My Progress"), `/sessions/[id]`, `/player-report`, `/highlights`, `/academy/progress`, `/cricket-cv`, plus `api/analysis/{development,history,my-progress,player-progress,player-report}`.

## What exists

- **My Progress** (`/coaching-history`): series charts for Technique mark /100 and Delivery speed km/h with deltas; session rows link to `/sessions/[id]` (individual session report with coach notes). `/sessions` redirects here.
- **Development** (`/development`): page with an `h1` and aria labels. Trend text feeds the Academy progress page (`a.trend`) and the AI practice plan (`latestAnalysis`).
- **Player report** (`/player-report`) and **Highlights** (`/highlights`, seeded by `scripts/seed-highlights.ts`).
- **Academy progress** (`/academy/progress`): lessons passed per track, "Lowest mark: {label} ({score})", trend line, lesson link, latest coach note with focus.
- **Cricket CV** (`/cricket-cv`, public `/cv/[slug]`).

## Findings

| ID | Sev | Finding |
|---|---|---|
| P4-03 | P1 | Home links to generic `/analyse`; only `/coaching-history` links to individual sessions. |
| P4-40 | P1 | Three places summarise progress (Home Progress, My Progress, Academy progress) with different windows (30 rows, history window, current level). A player can see three different "technique" figures. Needs one definition and window label. |
| P4-10 | P1 | Delivery speed series is uncalibrated. |
| P4-41 | P2 | Academy progress says "Lowest mark: X (score)". Score meaning is not explained; the empty state is clear: "Film a clip in Analyse and your lowest mark will show here." |
| P4-42 | P2 | Comparison across clips (same metric, two dates) not found as a player tool. History shows series only. |
| P4-43 | P2 | No goal setting. Not found in source. Do not imply goals in copy. |

## Distinguishing zero, unavailable and failed

`PlayerProgress` fails open (query failure looks like empty). `/coaching-history` and `/development` were not traced for the same behaviour; verify before the redesign.
