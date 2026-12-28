# Issue register delta (Phase 4.1)

IDs refer to `../phase-4/ISSUE_REGISTER.md`.

| ID | Status | Note |
|---|---|---|
| P4-01 parked `/availability` link | Fixed | Bookings link to My bookings; fixtures only when open |
| P4-02 "Clips analysed" capped at 30 | Fixed | True total plus window caption |
| P4-03 generic `/analyse` links | Fixed; audit corrected | `/sessions/[id]` and `/sessions/r-[id]` already existed and are permission-checked |
| P4-04 failed requests shown as zero | Fixed on Home | Error and Unavailable states |
| P4-06 Schedule lacked bookings | Fixed | Bookings first |
| P4-09 arm straightness | Fixed | "Bowling elbow angle", no legality wording |
| P4-10 uncalibrated speed | Fixed in single-clip UI | Net Lab speed left, flagged |
| P4-11 technique mark | Fixed | "Technique assessment" with note |
| P4-07 3D naming | Fixed (in-app) | '3D view' tab, '3D movement visualisation' heading, caption with limits; no public 3D claims |
| P4-57/58 Coach AI | Fixed (presentation) | AI identified, safety line, entitlement visible before sending; prompts, models, access unchanged |
| P4-14 junior Wellness and Coach AI | **Fix in separate PR #383** | Server-side enforcement from main; not merged; see JUNIOR_ACCESS_POLICY.md |
| P4-22 five nav definitions | Specified | No change |
| Environment | **Prepared, not run** | AUTHENTICATED_TEST_ENVIRONMENT.md; hosted project needs owner approval |
| P4-10 Net Lab pace presentation | **Open, owner approval** | NET_LAB_MEASUREMENT_REVIEW.md: label as estimate, show range and confidence |
| P4-11 note wording | Fixed | Matches the rules-based method |

## Merge sequence

1. #383 safeguarding (base main). Independent of the design stack; may merge first.
2. Design stack in order: #378, #379, #380, #381, #382. #377 is independent.
3. Nothing is merged or deployed by this work.

