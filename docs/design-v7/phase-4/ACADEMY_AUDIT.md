# Academy audit

Audit only. Sources: `src/app/(dashboard)/academy/**`, `components/academy/v1/*`, `lib/academy/*`, `lib/academy-v1/*`, `src/content/v1/academy.json`.

## Content actually present (counted from `academy.json`, content_version v1)

| Level | Tracks (lessons each) | Lessons | Marked `written` |
|---|---|---|---|
| Foundation | Batting 5, Bowling 5, Fielding 5, Game sense 5 | 20 | 20 |
| Club | same | 20 | 0 |
| Performance | same | 20 | 0 |

`levelComingSoon` makes a level "coming soon" when no lesson is written, and `/academy/level/[level]/[track]` redirects to the level page in that case. So **only 20 lessons are readable**; Club and Performance are placeholders. Lesson records have `id, title, goal, why, written, theory, practical`. Separate `drills` arrays were not found (count 0), so "drills" are lesson `practical` sections and the analysis `drillFor` text.

## Routes

`/academy` (AcademyHome inside PillarPageView), `/academy/progress`, `/academy/plan`, `/academy/lessons/[id]`, `/academy/lesson/[id]` (older form), level and track pages, pathways, certificates (`/academy/certificate/{trackKey|graduate}`), `/games`, `/qualifications`. Age bands come from date of birth or `age_years` (`lib/academy-v1/age.ts`, ages `MIN_AGE`..`MAX_AGE`); juniors have a separate coach/junior mobile route set (`expo/app/academy-junior.tsx`).

## Linkage to analysis (H)

- A result links to one lesson through `fixit-map` (deterministic, by weakest metric; about four lessons).
- **Practice plan**: `lib/academy/plan-ai.ts` writes a one-week plan with Claude Haiku 4.5. The prompt says: start the week from the latest analysis' lowest mark and development trend when `latestAnalysis` is present; do not invent marks; follow `coachGuidance` if a coach supplied it; keep to safe soft-ball practice; no diagnosis; no weight-loss advice. A coach can build a plan for a player or squad (`plan-build.ts`). So there is a programme generator, but it is **user- or coach-initiated, not automatic after an analysis**. Not run in this audit; output quality not verified.
- Lesson completion is by passing a lesson check (`passed` counts). Drill completion is not tracked.

## Findings

- **P4-12 (P1)** Two thirds of the lesson grid is not written. Do not show "Club" and "Performance" as available content or imply a full curriculum in any app or public copy; keep "coming soon" explicit.
- **P4-44 (P1)** Analysis to lesson mapping is coarse (about four lessons). A "Fix it" claim of personalised drills is not supported; describe as "a lesson for your lowest mark".
- **P4-45 (P2)** Two lesson routes (`/academy/lesson/[id]`, `/academy/lessons/[id]`) exist; the first has no `h1` in the page file. Consolidate.
- **P4-46 (P2)** The Academy pages use inline styles with white-on-dark cards (`academy/progress` uses `rgba(255,255,255,0.04)` cards and a `← Academy` text link) unlike the newer `PillarPageView` pages.
- **P4-47 (P2)** AI practice plan: label output as AI-generated and the "see a physio or GP" rule is only in the prompt; confirm the UI repeats it. Not verified.
