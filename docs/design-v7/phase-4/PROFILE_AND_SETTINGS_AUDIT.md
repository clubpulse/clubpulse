# Profile and settings audit

Audit only. Sources: `app/(dashboard)/profile/page.tsx`, `profile/edit`, `app/onboarding`, `app/account/guardian-consent`, `app/(dashboard)/cricket-cv`, `app/cv/[slug]`, `app/api/profile/route.ts`, `lib/profile/service.ts`.

## What exists

- **There is no `/settings` page.** Profile (`/profile`) shows details and a link "Edit" to `/onboarding?edit=1` (44 px minimum height, bordered pill). `/profile/edit` redirects when the profile fails to load.
- Date of birth and age: DOB wins; `age_years` is used where no DOB (`lib/academy-v1/age.ts`, editable once; 409 "Your age comes from your date of birth.").
- Guardian consent: `/account/guardian-consent`, `GuardianConsentPrompt`, `DobPrompt`, and `LockedAccount` in the shell.
- Cricket CV and public CV (`/cv/[slug]`).
- Onboarding: `needsOnboarding` redirect; edit mode via query.

## Findings

| ID | Sev | Finding |
|---|---|---|
| P4-69 | P1 | No consolidated settings: notifications, privacy, data download or deletion, units, linked accounts are not in one place. A self-service account deletion UI was not located; `api/profile/route.ts` and the privacy and terms pages mention deletion, so confirm what the player can actually do before writing copy. |
| P4-70 | P1 | Profile has no `h1` in its page file. |
| P4-71 | P2 | Editing the profile re-enters onboarding (`?edit=1`) rather than a focused edit form. |
| P4-72 | P2 | Public CV visibility: who can see `/cv/[slug]`, and a junior's CV, were not verified. Do not claim privacy in copy. |
| P4-73 | P2 | Wording of lock states (`LockedAccount`) needs editorial review with the safeguarding lead; not rendered. |
