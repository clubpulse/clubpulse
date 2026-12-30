# Junior Wellness safeguarding review (RC2-B, brief sections 11 to 13)

Status: **Age threshold 14 is provisional and unreviewed by a safeguarding lead.** Implemented and unit-tested. Not verified in an authenticated session, on a device, or with real consent records.

## Owner position

Wellness is age-appropriate and consent-controlled for juniors. Age 14 stays in the RC1 matrix for the sensitive features and is not extended to unrelated cricket development features. Free-text health notes and third-party health platforms stay closed to all juniors. No new sensitive data is collected. Parental consent never overrides a legal or third-party platform rule. Essential support is never restricted.

## Current matrix (changes since RC1 in bold)

| Feature | Junior rule | Why |
|---|---|---|
| Wellness overview, mental skills, My Routine, recovery education | Consent, any age | General content |
| Daily check-in (sleep, mood, soreness, stress), its trend | 14 to 17 with consent | Mood data about a child; provisional |
| Recovery and workload log | 14 to 17 with consent | Health information |
| Fitness programme (strength and speed sessions) | 14 to 17 with consent | No age bands; unreviewed |
| **General warm-up and cool-down lines** | **Consent, any age** | General preparation; see the warm-up review |
| Age-banded fitness reference | Consent; **own band only** | Older bands carried loaded work |
| Free-text health notes | Closed to all juniors | Highest risk |
| Health platform steps (Apple Health, Health Connect, Google Fit) | Closed to all juniors | Platform terms; consent cannot override |
| **Support signposting** | **Always open: no consent, any age, any lock state, signed out** | Protects the child |

Order of checks for a junior: essential features first (always allowed); consent withdrawn; consent missing; feature closed; age rule. Adults are allowed unchanged.

## What did not change

`UNDER_18_LOCK_ENABLED`, `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS`, `COMMUNITY_CROSSBAND_ENABLED`. Coaches and clubs still never see a junior's readiness. No new data collected.

## Stale copy still to correct

`src/components/v6/pages-logic.ts` (protected homepage copy) previously said Wellness is never shown on junior accounts. RC2-C owns that factual correction; confirm it landed in their report.

## Risks and gaps

1. Consent state is read from the existing under-18 lock records. Real records and edge cases (parent linked but unverified; guardian email confirmed then withdrawn) are untested against a database.
2. The age-banded under 11 and 11 to 13 content is open with consent but has not had a qualified review.
3. A junior under 14 with consent can use mental skills and routine. Whether that content suits every age is a safeguarding judgement, not a technical one.
4. Native Wellness screens are web views of the website pages, so web enforcement covers them. The legacy screen `expo/app/warmup/fitness.tsx` reads the API and so follows the new band filter.

## Decisions for the safeguarding lead (see SAFEGUARDING_LEAD_SIGNOFF.md)

Threshold 14; under 14 access to mental skills and routine; whether the age-banded basics stay open under 14; third-party health platforms; free-text notes.
