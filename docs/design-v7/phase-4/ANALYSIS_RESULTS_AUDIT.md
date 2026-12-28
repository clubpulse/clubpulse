# Analysis results audit

Audit only. Source: `lib/analysis/pose-metrics.ts` (2,502 lines), `components/analyse/*`, `components/sessions/SessionReportView.tsx`, `app/(dashboard)/coaching-history/page.tsx`.

## Basis of the score

The file states that ideal ranges are "coaching rules of thumb, not validated biomechanics. Treat scores as a guide." The user-facing score is a **Technique mark out of 100**. Confidence is capped, the overall score is hidden when the read is unclear, and a disclosure ("More detail") shows confidence and frames seen. This honesty is good and should be kept visible in the redesign.

## Metrics currently produced

| Mode | Metric labels in source |
|---|---|
| Bowling | Front knee brace (130 to 180 degrees), Bowling arm straightness (150 to 180), Arm position at release, Forward lean, Head stability, Arm height, Side bend, Eyes level, Front foot under hips, Front arm close |
| Batting | Front elbow height, Knee flex, Head position, Shoulder alignment, Hip rotation, Weight transfer, Bat angle from vertical, Back elbow, Wrist cock, Head over front foot, Balanced base |

Units: joint angles in degrees; speed in km/h (ball tracking); swing in pixels (`swing_px`, stored and passed to the Coach AI as a raw pixel value).

## Findings

- **P4-09 (P1) "Bowling arm straightness" and the elbow extension reference.** The elbow reference cites the 15 degree law, with a disclaimer that it is a single-camera estimate and "not a ruling on whether an action is legal". The metric name still reads like a legality test. Recommend "Arm extension at release (single camera estimate)", keep the disclaimer next to the number, and never show a pass/fail. Editorial and product-claim risk.
- **P4-11 (P1)** The Technique mark /100 is built from unvalidated ranges. Label it as a guide where it appears (Home, Progress, history chart, Academy), not only in a disclosure.
- **P4-10 (P1)** Speed: estimate with no calibration ("the frame is about one pitch wide"). Show as a band or "about 70 to 80 km/h" or leave it out of progress charts. Current chart "Delivery speed" with unit km/h and a delta implies precision.
- **P4-36 (P2)** `swing_px` is pixels, which have no meaning to a player and vary with camera distance. If shown, convert or hide.
- **P4-37 (P2)** Observations and drills are chosen deterministically from the weakest metric (`drillFor(weak)`); the lesson link is `/academy/lessons/${lessonIdForMark(weak.key, mode)}` via `lib/academy/fixit-map.ts`, which maps to only about four lessons (batting: skills-grip-stance, skills-front-foot-drive; bowling: skills-bowling-action, skills-line-length). Many metrics fall back to a default lesson. A player with a weak "Head position" and a weak "Weight transfer" may get the same lesson. Record: the link is rule-based, not personalised.
- **P4-38 (P2)** "Unique action noticed" panel: nature of "unique" not verified; confirm wording does not imply judgement.
- **Verified**: confidence capping, hidden overall score, retake guidance, and the more-detail disclosure all exist (S). Not verified in a rendered page.

## What the player can do next from a result

Retake guidance; Academy lesson link; a drill line; the paid-gated AI coaching read (`api/analysis/coaching-read` returns 402 with `PAID_FEATURE_MESSAGE` when the plan check fails; see COACH_AI_AUDIT); book an analysis review (`/coaches/[id]`).

## Recommended result hierarchy (not implemented)

1. One headline: the one thing to fix, with confidence stated in words.
2. Mark and trend with window label, marked "guide".
3. Evidence: frame with overlay and the measured value with unit and range.
4. Next step: lesson, drill, retake, or book a review.
5. Detail disclosure for all metrics and confidence.
