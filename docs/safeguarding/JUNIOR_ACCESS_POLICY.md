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

**Unknown age:** no date of birth is not eligible, unless a club has marked every active membership adult. This mirrors the lock's existing policy for unknown age. A person who adds a date of birth that shows 18 or over becomes eligible.

**Lookup failure:** refused (fail closed) with "We could not check whether this feature is available to you."

## What enforces it
`src/lib/safeguarding/adult-features.ts`: `adultFeatureDecision` (pure), `adultFeatureAccess` (fresh lookup each request), `refuseIfAdultFeatureDenied` (API 403 with `restricted: true`), `adultFeatureAction` (server actions). `src/components/safeguarding/RestrictedFeature.tsx` is the restricted-access screen for pages.

It does **not** depend on hidden navigation or on `UNDER_18_LOCK_ENABLED`. The account lock still runs first where it already did, so its messages and behaviour are unchanged.

## Surfaces covered
| Surface | Guard |
|---|---|
| Pages: `/wellness`, `/wellness/skills`, `/wellness/skills/[skillId]`, `/wellness/routine`, `/wellness/support`, `/wellness/fitness`, `/wellness/recovery`, `/companion` | Restricted screen before any data is read |
| API: `/api/wellness/readiness` (GET, POST), `/api/wellness/recovery` (GET, POST, DELETE), `/api/wellness/fitness` (GET), `/api/ai/companion` (POST) | 403 before any data is read; covers native bearer-token calls |
| Server actions in `src/lib/actions/wellness.ts` (9 functions, reads and writes) | Refusal result before any database access |
| Native app | It calls the same APIs and loads the same pages in its web view, so the guards apply. The native app itself is not changed |

## Not changed
Authentication, consent, RLS, account lock, feature flags, payments, AI prompts and models. No wellness record is deleted. No historical junior wellness information is served by the application.

## Remaining concerns and decisions
See `JUNIOR_ACCESS_SECURITY_QA.md` (data-layer access, club wellbeing check-in, Home and development links).
