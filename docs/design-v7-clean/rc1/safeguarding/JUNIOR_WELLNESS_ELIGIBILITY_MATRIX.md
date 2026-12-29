# Junior Wellness eligibility matrix (RC1-C)

Branch `design/shiftup-v7-clean`. Owner decision (RC1 brief section 10): Wellness is age-appropriate and parental-consent controlled for juniors. It is not adult-only. Nothing here changes `UNDER_18_LOCK_ENABLED`, `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS` or `COMMUNITY_CROSSBAND_ENABLED`, and no new health data or health functionality is added.

## 1. What was wrong before

Three layers disagreed.

| Layer | Behaviour before RC1-C | Reference |
|---|---|---|
| Hub tab bar (web and app) | Wellness hidden for juniors (`hideForJunior`) | `src/lib/nav/hubs.ts`, `expo/lib/hubs.ts`, `expo/lib/roleTabs.ts` |
| Web sidebar menu | Wellness links shown to juniors (`for: ['player']`; only `adult` links hidden) | `src/lib/nav/menu.ts` |
| Routes, server actions, APIs | `requireUser()` only; `refuseIfLocked` only acts when `UNDER_18_LOCK_ENABLED` is on | `src/app/(dashboard)/wellness/**`, `src/lib/actions/wellness.ts`, `src/app/api/wellness/**`, `src/app/api/steps/sync/route.ts` |

Hiding a tab was the only control, and the sidebar bypassed it. A junior could reach every Wellness page and API by URL. This is the "hidden navigation as access control" pattern the brief rules out.

## 2. One decision point

`src/lib/wellness/eligibility.ts` (pure policy table and `wellnessDecision`) and `src/lib/wellness/eligibility-server.ts` (looks the person up, never cached). The server enforces; navigation lists a section only if the table says some junior can ever use it (`sectionVisibleToJunior`).

Decision order for a junior: consent withdrawn, deny; consent not granted, deny; feature closed to juniors, deny; feature needs an age and age is unknown or too low, deny. Adults are allowed unchanged.

Consent is read from the existing under-18 lock records (verified linked parent, or emailed guardian confirmation, valid until the latest `general_participation` record is withdrawn). It is read for juniors even when `UNDER_18_LOCK_ENABLED` is off, so the flag stays untouched but a junior cannot reach a sensitive feature without consent. Adults see no change with the flag on or off. Parental consent is never treated as overriding a statutory or third-party platform age rule.

## 3. Feature-level matrix

"Consent" means a verified, un-withdrawn parent or guardian consent. Ages are whole years from date of birth (or `age_years`).

| Feature | Before (file) | Approved policy | Result now | Fail-safe reason |
|---|---|---|---|---|
| Wellness landing page (overview shell) | Open to any signed-in user (`wellness/page.tsx`) | Consent | Allowed with consent; sensitive cards gated individually | Page shell holds no data itself |
| Wellness check-in, mood and soreness, and trend (`checkin`) | Open (`readiness` API, `actions/wellness.ts`) | Not covered by a specific owner rule | 14 to 17 with consent. Under 14, unknown age, no consent, withdrawn: refused | Mood data about a child; fail closed pending safeguarding lead |
| Training workload and recovery log (`recovery_log`) | Open (`recovery` API and actions) | Not covered | 14 to 17 with consent | Soreness and notes are health information |
| Recovery education (sleep, hydration, ECB workload tables) | Open | Age-appropriate | Allowed with consent; tables already chosen by age | Existing age banding retained |
| Warm-up guidance (inside the fitness programme) | Open | Age-appropriate | Same as fitness programme | Not separable from the sessions |
| Fitness programme page (strength sets and reps, one set for all ages) | Open | Age-appropriate | 14 to 17 with consent; under 14 closed | No age bands in the content; needs qualified coach review (see section 6) |
| Fitness reference bands API (`fitness_bands`) | `refuseIfLocked` only | Age-appropriate | Allowed with consent (already banded by age) | |
| Mental skills | Open | Age-appropriate | Allowed with consent | General content |
| My Routine (tick list of habits) | Open | Age-appropriate | Allowed with consent | No health measurements |
| Support signposting | Open | Always valuable | Allowed with consent, any age | See open question 5 |
| Existing wellness trends | Same as check-in | Same | 14 to 17 with consent | |
| Health integrations (`/api/steps/sync` from Apple Health, Health Connect, Google Fit) | Open | Third-party platform ages apply | Closed to all juniors (403). Phone pedometer source `expo_sensors` unchanged | No approved policy; platform terms differ; consent does not override |
| Sensitive free-text health notes (readiness `notes`) | Open | Not approved | Closed to juniors. A request that includes a note is refused, not silently trimmed | Free text from a child is the highest risk |
| Coach and club visibility of readiness | `get_consented_readiness`, never juniors | Preserve | Unchanged | Existing safeguarding retained |
| Adult-specific services (menu items marked `adult: true`) | Hidden from juniors in the menu only | Preserve | Unchanged; see section 5 | Out of this stream's files |

## 4. Navigation

| Surface | Change |
|---|---|
| Web hub tabs | Wellness no longer hidden for juniors. Community still hidden |
| Phone hub tabs and role tabs | Same, mirrored. Parity test updated |
| Web sidebar | Already listed Wellness; now consistent with the above |
| Pages | Each Wellness page asks the server and shows a short notice instead of the content when refused |

## 5. Findings outside this stream (documented, not changed)

1. Menu items marked `adult: true` (Fee Offset, Charity, Scratch Cards, Raffle, Travel, Sponsor a Kid, Community Pot, Finance, Transfer Window, Points Table) are hidden from juniors only in the menu. Their routes and actions (for example `donateToCharity`, `applyFeeOffset`) have no age check. These are commercial files owned by RC1-B. Recommendation: server-side age checks reusing the same pattern, once the owner confirms the policy per service.
2. Public copy contradicts the policy: `src/components/v6/pages-logic.ts:40` says "Wellness and soreness tracking are never shown on junior accounts." That directory is protected, so it was not edited. Proposed wording: "Wellness for juniors is age-appropriate and needs a parent or guardian to say yes first. Mood check-ins are not offered under 14."
3. The same file family (`site-content.ts`) still says "500 Scores = £1" in two places. That belongs to RC1-B (standard rate is now 100 Scores = £1).
4. Coach notes "Wellness is never shown for under-18s" (`CoachRoster.tsx`, `form-guide/page.tsx`, `expo/app/my-students.tsx`) remain accurate: coaches still never see a junior's readiness.

## 6. Open questions for the safeguarding lead and owner

1. Is 14 the right threshold for mood and soreness check-ins, or should juniors under 18 have a different rule?
2. Should the fitness programme be reviewed by a qualified youth strength coach before opening under 14 (content flag `FITNESS_NEEDS_QUALIFIED_COACH_REVIEW`)?
3. Which health platforms, if any, may be offered to which ages (each platform sets its own age terms)?
4. Should consented juniors ever be allowed a short free-text note, and who reads it?
5. Should support signposting also be open to a junior without consent (it protects the child)? It is gated now because the account is locked without consent.
