# Safeguarding release checklist

Nothing here is done by Claude. Owner approval is required for every production step. Nothing is merged, deployed or applied by this work.

## Identifiers
- Application PR: #383, branch `safeguarding/under-18-wellness-coach-ai`, base `main`.
- Migration file (exact): `supabase/migrations/20261228000001_junior_feature_data_boundary.sql`
- Rollback file (exact): `supabase/rollbacks/20261228000001_junior_feature_data_boundary.down.sql`
- Production project: `nzdejcuvqpebmcqahups` (production only; there is no staging project).

## 1. Pre-deployment checks
- [ ] Run every query in PRODUCTION_GRANTS_VERIFICATION.md; attach results (no row content).
- [ ] No additional policy on the seven tables that a coach, parent or safeguarding role relies on (section 2).
- [ ] `rls_forced` is false on all seven tables (section 3 relies on owner bypass).
- [ ] `is_adult_for_features` does not already exist.
- [ ] Record row counts (section 5) and `unknown_dob` count (section 6).
- [ ] Decide whether adults with no recorded date of birth should be asked to add one before deployment (they will lose Wellness and Coach AI under fail-closed). See AGE_ASSURANCE_SPECIFICATION.md.
- [ ] #383 CI green (`web`, `netlab`, `audit`, `secrets`), reviewed, approved by the owner.
- [ ] Stack plan agreed (section 6 below).

## 2. Deployment sequence (application first, then database)
The application guard is a superset of the database guard, so the application goes first and the database policy is a backstop.
1. Owner merges #383 to `main`; the normal production deploy runs.
2. Smoke test as an adult (Wellness, check-in, Coach AI work), and as a junior (all refused, no links shown).
3. Only then apply the migration (step 3).

## 3. Database deployment (owner, explicit production-change approval)
1. Take a point-in-time marker (Supabase backup or note the time).
2. Apply `20261228000001_junior_feature_data_boundary.sql` in the SQL editor in one transaction.
3. Re-run verification sections 2, 3 and 5.

## 4. Post-deployment verification
- [ ] Row counts identical to the pre-deployment record.
- [ ] Policies: original `own only` policies plus seven `adults only` policies.
- [ ] Adult account: check-in submit, readiness read, Coach AI message all succeed.
- [ ] Under-18 account (existing real test account, own data only): direct read and write via the API return no rows / are denied; the app shows no entry points.
- [ ] Account with unknown date of birth: refused (expected, fail closed).
- [ ] Club wellness average still renders for adult club admins.
- [ ] Safeguarding / admin views that use the admin client still load.

## 5. Rollback
1. Run `20261228000001_junior_feature_data_boundary.down.sql` (drops the seven policies and the helper; no row is touched).
2. Re-run verification section 2: originals only.
3. The application guard stays in place; revert PR #383 only if the app behaviour itself must go.

## 6. Known compatibility risks
- **Fail-closed adults:** an adult with no date of birth loses direct and app access to these features until a date of birth is on file.
- **Club-junior flag:** an adult marked `is_junior` in any active membership is treated as junior (matches the app rule).
- **Session-client readers:** any future code reading these tables through a user session (not the admin client) will see nothing for non-adults. Today all reads use the admin client.
- **Grants:** if production grants differ from the harness, the migration is still correct (policies, not grants), but the verification result should be recorded.
- **Self-declared date of birth:** the boundary is only as good as the recorded date; see AGE_ASSURANCE_SPECIFICATION.md.
- **Design stack:** see below.

## 7. Stacked design branches and the safeguarding corrections
Finding: #383 touches 41 files; the design stack (#382 and below) touches 578; three files overlap and two conflict when #383 and #382 are combined: `src/app/(dashboard)/dashboard/page.tsx` and `src/components/home/TodayPlayer.tsx` (`companion/page.tsx` auto-merges). So the stack WILL need a conflict resolution, and a careless resolution could overwrite the safeguarding changes. Specifically, the design Home gates Wellness on `!audience.junior` only, and shows the Coach AI row (including its plan upsell link) to every player.

Mitigation, verified: branch `stack-check/safeguarding-into-design` (commit b2cc44e3) is a trial merge of #383 into #382 with the conflicts resolved so that the safeguarding rules win (Wellness row uses `!adultFeaturesBlocked(audience)`; the Coach AI row is wrapped in `coachAiOpen`). On that merge: `tsc` clean, eslint clean, the 81 safeguarding tests and the Home/nav/dashboard tests pass. The source-guard tests in `safeguarding.access-paths.test.ts` fail if the Coach AI row is ever rendered outside the eligibility check, so an overwrite fails CI.
Recommended order: merge #383 first, then rebase the design stack onto `main`, taking the resolution from that branch. The branch is a review aid, not a PR, and is not merged.
