# Player Home audit (Today, Progress, Schedule)

Audit only. Verification: S = source, none rendered (see ACCESSIBILITY_AUDIT).

Sources: `src/app/(dashboard)/dashboard/page.tsx`, `HomeTabs`, `TodayPlayer`, `PlayerProgress`, `PlayerSchedule`.

## The five questions

| Question | Answered on Home? | How |
|---|---|---|
| What should I work on today? | Partly | "One Fix" card from the latest pose analysis: `pickFix` takes the weakest non-excused metric. No analysis means no fix. |
| What am I developing? | Weak | Technique Mark on Progress (30 most recent pose rows). No development themes, goals or trend text on Today. |
| What training have I completed? | Weak | "This week at nets" count and Recent sessions list. No drills, lessons or plan completion. |
| What is my next session? | Not reliably | "Next up" is the first club fixture (linking to a parked page) or, with no fixture, the line "Next up: Film a clip". Coaching bookings, scheduled training and the practice plan are not shown. |
| What is my next step? | Partly | Ask Coach AI row (always shown) and One Fix. No programme-driven next step. |

## Statistics traced to source

| Shown | Source | Window and behaviour | Issue |
|---|---|---|---|
| Greeting "Ready for nets, {name}?" | profile name | none | Fine. Assumes the player nets today. |
| Cricket thought | `quoteFor` rotation | rotates | Decorative; no data. |
| One Fix | latest `analysis_results` pose row, `pickFix` | latest only | Hides when no pose row; no explanation of what is lowest or how scored. |
| "This week at nets" | `netsSessionsThisWeek`: technique sessions plus loose pose analyses, last 7 days | fails open to 0 | Failure looks like zero (P4-04). |
| "Scores earned" | `getPlaySummary().recent` filtered to 7 days | ledger window is limited | Can under-report; P4-05. |
| Technique Mark | last 30 pose rows (`.limit(30)`) | rolling 30 rows | Label should say it is a recent average. |
| "Clips analysed" | `rows.length`, capped at 30 | max 30 | **Misleading**: a player with 80 clips sees 30 (P4-02). |
| Recent sessions | same rows | | Each row links to generic `/analyse` (P4-03). |
| Schedule fixtures | `getMyFixtures`, limit 28, returns `[]` on any error | | Error shows "No fixtures listed yet." (P4-04). |

## Findings

- **P4-02 (P1)** "Clips analysed" is capped at 30 by the query limit. Rename to "Recent clips" or use a count query. S complexity.
- **P4-03 (P1)** "Open my last clip" and every Recent sessions row link to `/analyse`, not to the individual result. Individual session reports exist at `/sessions/[id]` (`SessionReportView`, coach notes via `loadBallNotes`) and `/coaching-history` links to them. Link Home rows the same way. S.
- **P4-04 (P1)** Zero, unavailable and failed are indistinguishable. Distinguish: no data yet, not available, could not load (with retry). M.
- **P4-05 (P2)** Scores earned this week uses a limited ledger window; use a dated sum.
- **P4-06 (P1)** Schedule shows club fixtures only. It has no coaching bookings (they exist at `/coaching?tab=my-bookings`), no practice plan (`/academy/plan`) and no lesson due. The coaching row links to a partnership search, not to bookings. M-L.
- **P4-01 (P1)** `/availability` link to a parked route (see shell audit).
- **P4-24 (P2)** No empty-state guidance for a brand-new adult: One Fix absent, nets 0, Technique Mark absent. A first-run path ("Film your first clip") is not stated on Today. Not rendered, so exact first-run appearance is unverified.

## Recommendation (design, not implemented)

One Today column: next scheduled thing (booking, fixture or plan session), One Fix with its lesson, last result link, completed this week. Progress: Technique Mark with window label and the individual clips list. Schedule: bookings plus fixtures plus plan sessions in one dated list. Reuse the existing data sources; add a bookings query to Home. Complexity M-L.
