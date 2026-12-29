# Safeguarding verification results (RC1-C)

Scope: junior Wellness access only. Honest status: implemented and unit-tested. Nothing was verified in an authenticated session, on a phone or simulator, in Firefox or WebKit, or with a screen reader.

## Implemented

| Control | Where |
|---|---|
| Central policy table and decision | `src/lib/wellness/eligibility.ts` |
| Server lookup, 403 JSON for APIs, refusal result for actions | `src/lib/wellness/eligibility-server.ts` |
| API routes | `api/wellness/readiness` (GET, POST, notes), `api/wellness/fitness`, `api/wellness/recovery` (GET, POST, DELETE), `api/steps/sync` (health platforms only) |
| Server actions | `src/lib/actions/wellness.ts`: today, save and trend, checklist, routine, recovery log |
| Pages | `/wellness`, `/fitness`, `/recovery`, `/routine`, `/skills`, `/skills/[skillId]`, `/support` |
| Navigation derived from the policy | `src/lib/nav/hubs.ts`, `expo/lib/hubs.ts`, `expo/lib/roleTabs.ts`, comment in `src/lib/nav/bottom.ts` |

## Verified by automated tests (mocked data access, no real accounts)

| Case | Test file | Result |
|---|---|---|
| Adult allowed everywhere | `wellness.eligibility.test.ts` | Pass |
| Eligible junior 14 to 17 with consent | same | Pass |
| Junior under 14 with consent | same | Pass |
| Unknown age fails closed for age-gated features | same | Pass |
| Junior without consent (unlinked guardian) | same, `wellness.eligibility-routes.test.ts` | Pass |
| Revoked consent | same | Pass |
| Unauthorised (no session) | `wellness.eligibility-routes.test.ts`, `wellness.eligibility-steps.test.ts` | 401, no write |
| Direct API access by each subject | `wellness.eligibility-routes.test.ts` | 403 and no read or write |
| Note refused for a consented teen | same | Pass |
| Steps sync from health platforms refused; phone pedometer untouched | `wellness.eligibility-steps.test.ts` | Pass |
| Web and phone nav agree with the table; Community still absent | `wellness.eligibility.test.ts` | Pass |

Also run: `npx tsc --noEmit` (web and expo), eslint on changed paths, `npm run lint:emoji`, `npm run lint:stack`, and the related existing suites (`hubs`, `expo.hubs-parity`, `launch.nav`, `nav.menu`, `expo.tabs-design`, `expo.home-parity`, `coach-parent.platforms`, `wellness.*`, `account.lock*`). Full Jest and `next build` were not run in this stream (shared memory limit).

## Existing tests changed (policy change, not weakened)

| File | Change |
|---|---|
| `hubs.test.ts` | Junior bar now `Home, Analysis, Wellness, Academy`; Community still absent |
| `expo.hubs-parity.test.ts` | Junior footer includes Wellness; Community still absent |
| `launch.nav.test.ts` | Junior bar includes Wellness; Community still absent |
| `account.lock-actions.test.ts`, `wellness.api.test.ts` | Added a mock of the new Wellness gate so those tests keep exercising the lock and the service calls |

## Not verified

- Real consent records, real linked parents and real dates of birth in the database.
- That the date-of-birth and age fallback behave for real accounts (the lookup helpers were mocked).
- Page rendering of the refusal notice in a browser, on a phone, or with assistive technology. No accessibility claim is made.
- The `UNDER_18_LOCK_ENABLED` on and off paths against a real database.

## Safe-failure behaviour

Any lookup that cannot show consent counts as no consent. An unknown age closes age-gated features. Refusals are 403 with a plain message, never a silent drop of data. Hidden navigation is not relied on anywhere.
