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
| P4-10 Net Lab pace presentation | **Approved; fixed in draft PR #384 (base main)** | "Estimated pace", contest value labelled first detection and withheld at low confidence; range and confidence need a tracker-contract and storage change (open) |
| P4-59 closure of safeguarding access paths | **Fixed in PR #383 (second pass)** | Check-in, nav, Home, Development links; restrictive RLS migration authored, NOT applied |
| P4-60 authenticated environment | **Blocked** | No container daemon here; hosted project needs owner approval; see MIGRATION_FIDELITY_REPORT.md |
| P4-61 restricted-feature recommendations (Scores challenges, rewards goals, Home copy, AI nudges) | **Fixed in PR #385 (draft)** | Deterministic filtering only; no change to earning amounts, conversion or full-house threshold (owner decision pending) |
| P4-62 Net Lab tracker contract v2 | **Implemented in PR #386 (draft, base #384)** | Range, confidence, provenance; migration `20261228000010` authored, NOT applied; flag `NET_LAB_PACE_STORED` |
| P4-63 "Release speed" wording on web and native | **Fixed in PR #386** | Now "Estimated pace"; parity tests strengthened |
| P4-64 safeguarding release docs | **Added to PR #383** | `SAFEGUARDING_RELEASE_CHECKLIST.md`, `PRODUCTION_GRANTS_VERIFICATION.md`, `AGE_ASSURANCE_SPECIFICATION.md` |
| P4-65 stacked-branch overwrite risk (#383 vs #382) | **Mitigated, owner action** | Conflicts in dashboard page and TodayPlayer; resolution proven on branch `stack-check/safeguarding-into-design` (not a PR) |
| P4-66 production read-only safeguarding verification | **Done** | Real findings in PRODUCTION_GRANTS_VERIFICATION.md section 8; migration still NOT applied |
| P4-67 fidelity gaps (profiles, role enum, grants, extensions, ordering) | **Baseline corrected and tested** | Remaining gaps: `creds_wallets`, one duplicate auth trigger, full schema dump |
| P4-68 hosted staging | **Provisioned (free, $0), empty** | Org ShiftUp Staging, project ref ahuntxoielnymgiazwkz. Seeding and Playwright blocked: workspace cannot reach Supabase hosts. See LOCAL_EXECUTION_GUIDE.md |
| Phase 4.2 Analysis redesign | **Not started (stop condition)** | Requires a working authenticated environment to baseline the existing Analysis experience |
| P4-11 note wording | Fixed | Matches the rules-based method |

## Merge sequence

1. #383 safeguarding (base main) and #384 Net Lab pace presentation (base main). Both independent of the design stack; may merge first.
2. Design stack in order: #378, #379, #380, #381, #382. #377 is independent.
3. Nothing is merged or deployed by this work.

