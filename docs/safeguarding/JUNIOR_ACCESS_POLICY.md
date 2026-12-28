# Junior access policy: Wellness and Coach AI

Status: proposed launch policy, implemented in this branch for independent review. Not merged, not deployed.

## Policy
- Under-18 accounts, including those with parental consent, must not access **Wellness** or **Coach AI**.
- Existing Community restrictions are unchanged.
- Permitted Analysis, Academy, development and other junior functionality is unchanged.
- Adult access stays subject to the existing availability and entitlement rules (Coach AI still needs the paid plan check, and answers 402 without it).

## Who is treated as under 18
Exactly the account lock's own rule (`lockStatus` in `src/lib/account/lock.ts`), so the two cannot disagree:
- a date of birth under 18, or
- any active club membership marked junior (one junior mark wins, even if the date of birth says 18 or over).

**Unknown age:** a missing date of birth is **not eligible**, whatever the club marks say. `club_members.is_junior` is `NOT NULL DEFAULT FALSE` (migration `20261111000002`), so "false" cannot tell "a club marked this person an adult" from "nobody ever marked them". That is not authoritative evidence of age. (The account lock still lets a club-marked adult without a date of birth carry on; that is the lock's own policy and is unchanged. Wellness and Coach AI need a known date of birth.) A person who adds a date of birth showing 18 or over becomes eligible. The date of birth itself is self-declared once and then protected from change (`20261122000026`); it is the authoritative field the platform has, not independent proof of age (see residual risk in the QA file).

**Lookup failure:** refused (fail closed) with "We could not check whether this feature is available to you."

## What enforces it
`src/lib/safeguarding/adult-features.ts`: `adultFeatureDecision` (pure), `adultFeatureAccess` (fresh lookup each request), `refuseIfAdultFeatureDenied` (API 403 with `restricted: true`), `adultFeatureAction` (server actions). `src/components/safeguarding/RestrictedFeature.tsx` is the restricted-access screen for pages.

It does **not** depend on hidden navigation or on `UNDER_18_LOCK_ENABLED`. The account lock still runs first where it already did, so its messages and behaviour are unchanged.

## Database enforcement
Migration `20261228000001_junior_feature_data_boundary.sql` (authored, **not applied**; the owner reviews and applies it; rollback in `supabase/rollbacks/`) adds `public.is_adult_for_features(uuid)` and one RESTRICTIVE policy per table (`wellness_readiness`, `wellness_checklist_ticks`, `wellness_routines`, `wellness_recovery`, `wellness_share_consent`, `wellbeing_checkins`, `ai_conversations`). It uses the same rule as the application: known date of birth of 18 or over and no active junior club mark. It hides a junior's own historical rows from their own database session and blocks direct reads, creates, changes and deletes. It deletes nothing; the service role (the application's admin client, safeguarding and administrative access) is unaffected.

## Surfaces covered
| Surface | Guard |
|---|---|
| Pages: `/wellness`, `/wellness/skills`, `/wellness/skills/[skillId]`, `/wellness/routine`, `/wellness/support`, `/wellness/fitness`, `/wellness/recovery`, `/companion` | Restricted screen before any data is read |
| API: `/api/wellness/readiness` (GET, POST), `/api/wellness/recovery` (GET, POST, DELETE), `/api/wellness/fitness` (GET), `/api/ai/companion` (POST) | 403 before any data is read; covers native bearer-token calls |
| Server actions in `src/lib/actions/wellness.ts` (9 functions, reads and writes) | Refusal result before any database access |
| Club wellbeing check-in actions in `src/lib/actions/wellbeing.ts` (`submitCheckin`, `getMyCheckins`, `getThisWeeksCheckin`) | Same refusal. The coach and admin aggregate (`getWellbeingAggregate`) is unchanged |
| Direct database API (anon key and the person's own token) | Restrictive policies above (once applied) |
| Links: menu and bottom tabs (Wellness group and tab, Coach AI), Home daily check-in card, Home Wellness pillar card and its fact line, Home "Ask Coach AI" row, Development page Coach AI prompt | Hidden for anyone not eligible, including independent juniors and unknown age. The server still refuses regardless |
| Native app | It calls the same APIs and loads the same pages in its web view, so the guards apply. The native app itself is not changed |

## Not changed
Authentication, consent, RLS, account lock, feature flags, payments, AI prompts and models. No wellness record is deleted. No historical junior wellness information is served by the application.

## Remaining concerns and decisions
See `JUNIOR_ACCESS_SECURITY_QA.md` (data-layer access, club wellbeing check-in, Home and development links).
