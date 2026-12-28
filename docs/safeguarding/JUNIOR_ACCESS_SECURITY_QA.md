# Junior access: security QA

## Tests added
`src/__tests__/safeguarding.adult-features.test.ts` (42 tests):
- Pure rule: consented junior, junior without consent, club-marked junior with adult date of birth, exact 18th birthday, unknown age (with and without club adult mark), adult.
- Direct API requests for a consented junior, a junior without consent and unknown age: 7 endpoints each return 403 and the wellness service and Coach AI function are never called.
- Server actions: all 9 Wellness actions refuse a consented junior; lookup failure refuses.
- Flag independence: consented junior refused with the account-lock flag off and on; a junior without consent still receives the lock's own response (`locked`, `needs_parent`) first.
- Adults: allowed when entitled; Coach AI still 402 without the plan; signed-out still 401.
- Direct URL: every page in the Wellness tree plus Coach AI calls the restricted screen before any data call, and a test fails if a new Wellness page is added without the guard.

Real Postgres (`src/__tests__/sql/junior-wellness-boundary.sql`, run inside `view-rls.postgres.test.ts` after all 149 migrations): a stranger reads no wellness rows or consent; a coach has no table access; `get_consented_readiness` omits an under-18 who has switched sharing on and includes the consenting adult; nobody writes or reads another person's rows.

## Results
See the PR description for the CI run on the final commit.

## Remaining data-layer concerns (documented, not changed)
1. **Own-only RLS applies to every age.** `wellness_readiness`, `wellness_checklist_ticks`, routine, recovery and `wellness_share_consent` allow a signed-in person to read and write their own rows directly through the database API. A junior holding a valid session could still do that outside the application. The application no longer serves or accepts it. A database-level restriction would need a migration (for example a policy using the same junior test as the lock) and owner approval; none is included here and nothing was applied to any database.
2. **Coach AI conversation tables** (`ai_conversations` and messages) have the same own-only pattern. Same recommendation.
3. **Existing junior records are kept, as instructed.** They are not deleted, and the application no longer reads them back to the junior. Coach summaries already exclude juniors.

## Broader findings (separate, not changed here)
- **Club wellbeing check-in** (`src/lib/actions/wellbeing.ts`: `submitCheckin`, `getMyCheckins`, `getThisWeeksCheckin`) is a different feature from Wellness. It checks the account lock only, not age. Needs its own policy decision.
- **Presentation links:** Home's "Daily check-in" card (`lib/home/cards.ts`), the pillar fact line (`lib/nav/pillar-facts.ts`) and a Coach AI link on the development page can send a junior to a page that now shows the restricted screen. Cosmetic; hide them for under-18s in a follow-up.
- **Rate-limit and AI cost:** an ineligible request is refused before the rate limiter and before billable AI work.
- **Edge case:** if the club-membership lookup alone fails while the date of birth shows 18 or over, a club-marked junior would be treated by date only. The lookups are not transactional; failure of the profile lookup refuses.

## Not verified
No authenticated browser run (environment blocked). No physical device or native app run. Page behaviour is verified by source-order test and by the shared rule, not by a rendered session.

## Merge sequence
This branch is based on `main` and has no dependency on the V7 design stack. It can merge first and independently. The design stack (#378 to #382) is independent of it.
