# Analysis terminology register (Phase 4.1)

Calculation inspected before renaming. `armStraightness` (`lib/analysis/pose-metrics.ts`) is the shoulder-elbow-wrist angle at the elbow, taken over a window before release where the wrist is above the shoulder. It measures elbow angle in a single camera view. It says nothing about legality.

| Was | Now | Where |
|---|---|---|
| Bowling arm straightness | Bowling elbow angle (old saved rows mapped via `displayMetricLabel`) | pose-metrics, pose-overlay, coaching-causes, reference, `lib/launch/fix.ts`, `lib/analysis/terminology.ts` |
| Elbow extension / "above the 15 degree reference in the Laws" | Elbow extension estimate; no over-limit colouring or legality wording; "SHIFTUP does not judge whether a bowling action is legal" | AnalyseClient |
| One fix / Your one fix | Technical focus | AnalyseClient, OneFixCard, SessionReportView, Home |
| Technique mark / score | Technique assessment (with a limitations note) | coaching-history, PlayerProgress |
| Delivery / release speed (km/h) | Removed from progress charts, session reports, ball-track and pitch map | see ANALYSIS_MEASUREMENT_LIMITATIONS.md |

Kept: confidence caps, hidden results, single-camera disclaimer. Scoring algorithms, models and thresholds are unchanged.
Left for editorial phases: starter chip wording, Net Lab "Pace" contest (server stump-scale reading), swing in pixels.
