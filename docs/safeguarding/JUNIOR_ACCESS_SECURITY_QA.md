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

## Access-path closure (second pass)

### Club wellbeing check-in
Decision: it is part of Wellness for this policy (physical and mental ratings, weekly). `submitCheckin`, `getMyCheckins` and `getThisWeeksCheckin` now refuse an ineligible person after the lock check and before any database read. The coach and admin aggregate (`get_wellbeing_aggregate`, counts only) is unchanged, so existing historical responses still appear in the aggregate. The `CheckinForm` component is not mounted by any page today and `/wellbeing` is only an alias to `/wellness` in the native app map, so the server action was the only live entry point. The Scores weekly challenge list (`scores-engine.ts`) still contains "Do your wellbeing check-in" for everyone; I did not touch Scores logic. It now leads a junior to the restricted screen. **Finding for the owner.**

### Direct database access: confirmed gap, correction authored
Test result (real Postgres, all migrations applied, migration `20261228000001` withheld): a junior's own signed-in session reads their own historical `wellness_readiness` rows directly (2 rows returned). With the migration applied, reads return nothing, and creates, changes and deletes are refused, for a consented junior, an under-18 whose club has not marked them, a club-marked junior with an adult date of birth, and a person with no date of birth, across all seven tables. The adult keeps full own-row access, cannot reach anyone else's rows, and the coach summary is unchanged. Historical rows are counted afterwards and none is lost.

**Grants caveat.** In the test database, `authenticated` holds only SELECT on these tables because the harness has no Supabase default privileges. The test grants write privileges explicitly to mimic Supabase's defaults, and revokes them afterwards. No migration revokes writes on these seven tables, so on production a junior with a valid token can probably write directly as well. The owner should confirm with this read-only query before applying anything:
`select table_name, string_agg(privilege_type, ',') from information_schema.role_table_grants where grantee = 'authenticated' and table_schema = 'public' and table_name in ('wellness_readiness','wellness_checklist_ticks','wellness_routines','wellness_recovery','wellness_share_consent','wellbeing_checkins','ai_conversations') group by 1;`

The migration is narrow: one function and seven restrictive policies. It is not applied to any database. Rollback: `supabase/rollbacks/20261228000001_junior_feature_data_boundary.down.sql` (tested to run). Administrative and safeguarding access: the service role and `SECURITY DEFINER` functions are not subject to these policies. Any staff tool that reads these tables through an ordinary user session would stop seeing junior rows; I found none, but the owner should confirm.

### Unknown date of birth
Question: can club membership show an unknown-DOB person is an adult? No. `club_members.is_junior` is `NOT NULL DEFAULT FALSE`, so a false value is also what every unmarked membership holds. Wellness and Coach AI therefore require a known date of birth of 18 or over. This is stricter than the account lock, which lets a club-marked adult without a date of birth continue; the lock is unchanged. Effect: an adult with no date of birth sees the "add your date of birth" message until they add one. **Residual risk, not fixable in code:** the date of birth is self-declared (set once at sign-up or later, then protected from change). A minor who enters an adult date of birth would be treated as an adult. The platform holds no independent proof of age; closing that needs a verification process (decision for the owner).

### Alternate entry points reviewed
| Entry point | Result |
|---|---|
| Pages, APIs, server actions | Guarded (first pass) |
| Club wellbeing check-in actions | Guarded now |
| Direct database API | Migration authored, not applied |
| Native app tabs and web views | Use the same APIs and pages; guarded. Native code unchanged. Its rewards goals still list "Ask Coach AI" and "Warm-Up" (`lib/mobile/rewards-logic.ts`): **finding**, Scores area, not changed |
| `/api/ai/earning-nudges` | Not Coach AI; it suggests Scores earning actions and its prompt text includes the `/companion` link. **Finding**, AI prompt, not changed |
| `components/layout/Sidebar.tsx` `NAV_LINKS` (contains Coach AI) | Exported but unused by any page; left as is. **Finding** |
| Menu, tabs, Home check-in card, Home Wellness pillar card and fact, Home "Ask Coach AI" row, Development page prompt | Hidden for ineligible people (this pass) |

A snapshot test lists every source file that links to `/wellness` or `/companion`, so a new link is noticed in review.

### Other findings
- **Rate-limit and AI cost:** an ineligible request is refused before the rate limiter and before billable AI work.
- **Edge case (unchanged):** the lookups are not transactional; failure of any lookup refuses.
- **Scores copy:** the score card text on Home still says "Check in or finish a lesson to start your week". Copy only; not changed.

## Tests added in the second pass
`src/__tests__/safeguarding.access-paths.test.ts`: check-in actions refused for a consented junior, an independent junior with no club, and unknown age; adult reaches the data layer; menu, tabs and bar; `getAudience` marks independent juniors and unknown age as blocked while an adult is not; Home cards omit the check-in for the three ineligible cases and keep it for an adult; the pillar fact reads no wellness data when closed; Home Today row and Development page source guards; link inventory snapshot. The pure rule test now asserts that a club adult mark does not make an unknown age eligible. The real-Postgres file `junior-wellness-boundary.sql` covers direct reads, creates, changes and deletes on all seven tables for five people, adult access, and preservation of historical rows. Without the migration the same file fails (verified).

## Not verified
No authenticated browser run (environment blocked). No physical device or native app run. Page behaviour is verified by source-order test and by the shared rule, not by a rendered session.

## Merge sequence
This branch is based on `main` and has no dependency on the V7 design stack. It can merge first and independently. The design stack (#378 to #382) is independent of it.
