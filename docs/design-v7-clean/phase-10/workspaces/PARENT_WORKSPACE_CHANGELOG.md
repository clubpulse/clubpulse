# Parent workspace changelog (Phase 10B)

Presentation only. Confirmation alerts, consent handling, age checks and API calls are unchanged.

| File | Change |
|---|---|
| `app/parent-controls.tsx` | Panels and kit buttons. Existing Alert confirmations kept. An invented empty-state body was removed. |
| `app/register-child.tsx` | Styles only: labelled inputs, 44 pt fields and choices, busy state. Refs, date auto-advance, validation, keyboard offset untouched. |
| `app/junior/[id].tsx` | Row list with switch rows and status tags. Medical notes and emergency contact retained. |
| `app/report-concern.tsx` | Kit chips and fields; danger button; 10-character minimum kept. |
| `app/community/approvals.tsx` | Alert confirm kept; buttons carry full labels ("Approve X connecting with Y"). No in-page title (the Stack header supplies it). |
| `app/safeguarding.tsx` | Button roles on Pressables only. |
| `(tabs)/children.tsx`, `(tabs)/safety.tsx` | Unchanged; composed from Stream A shared Blocks. |

Tone: calm, plain, no cartoon or protective styling for juniors, no new copy about consent or checks.
