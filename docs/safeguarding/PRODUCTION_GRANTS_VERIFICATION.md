# Production grants and policy verification (read-only)

Purpose: confirm what production actually allows before the data-boundary migration `20261228000001_junior_feature_data_boundary.sql` is approved for production. Run by the account owner in the Supabase SQL editor for project `nzdejcuvqpebmcqahups`.

Rules
- Every statement is a SELECT against the system catalogues, or an aggregate count. None reads a customer's content.
- Nothing here changes data, grants, policies or functions.
- Paste the results into the release checklist. Do not paste any row content anywhere.

The seven tables: `wellness_readiness`, `wellness_checklist_ticks`, `wellness_routines`, `wellness_recovery`, `wellness_share_consent`, `wellbeing_checkins`, `ai_conversations`.

## 1. Grants on the seven tables (the existing query from JUNIOR_ACCESS_SECURITY_QA.md)
```sql
select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('wellness_readiness','wellness_checklist_ticks','wellness_routines','wellness_recovery','wellness_share_consent','wellbeing_checkins','ai_conversations')
  and grantee in ('anon','authenticated','service_role','public')
group by 1, 2 order by 1, 2;
```
Expect: `authenticated` holds INSERT/SELECT/UPDATE/DELETE (Supabase default). If so, a junior's own token can write directly today and the migration is needed. `anon` should hold nothing useful because every policy is `TO authenticated`; record it if it holds privileges.

## 2. Row security is on, and which policies exist
```sql
select c.relname as table_name, c.relrowsecurity as rls_on, c.relforcerowsecurity as rls_forced
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('wellness_readiness','wellness_checklist_ticks','wellness_routines','wellness_recovery','wellness_share_consent','wellbeing_checkins','ai_conversations')
order by 1;

select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename in ('wellness_readiness','wellness_checklist_ticks','wellness_routines','wellness_recovery','wellness_share_consent','wellbeing_checkins','ai_conversations')
order by tablename, policyname;
```
Expect: RLS on for all seven, and only own-rows policies (`auth.uid() = user_id`). Any additional policy (for example one letting coaches, parents or safeguarding roles read rows through a session) MUST be listed in the checklist: a RESTRICTIVE policy is ANDed with every policy and would also block that path for non-adult sessions. Adult sessions are unaffected.

## 3. Relevant functions and SECURITY DEFINER
```sql
-- Does the new helper name already exist?
select p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'is_adult_for_features';

-- SECURITY DEFINER functions that mention the seven tables (these bypass row security for their owner)
select p.proname, pg_get_function_identity_arguments(p.oid) as args, pg_get_userbyid(p.proowner) as owner
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and p.prosrc ~* '(wellness_readiness|wellness_checklist_ticks|wellness_routines|wellness_recovery|wellness_share_consent|wellbeing_checkins|ai_conversations)'
order by 1;
```
Expect: no existing `is_adult_for_features`. Known SECURITY DEFINER readers include the club wellness-average function (adults only, aggregated). They are NOT affected by the new policies (owner bypasses RLS unless forced); confirm `rls_forced` is false in section 2.

## 4. Service role and administrative access
```sql
select rolname, rolbypassrls from pg_roles where rolname in ('service_role','authenticated','anon','postgres');
```
Expect `service_role` to bypass RLS. The app's admin client (safeguarding, administrative and server-side reads) uses it, so those paths are unchanged by the migration. Administrative or safeguarding access through a normal `authenticated` session, if any exists, would be blocked for rows of non-adult subjects: confirm none does (section 2 shows no such policy; the code audit found all reads of these tables use the admin client).

## 5. Historical records (counts only)
```sql
select 'wellness_readiness' t, count(*) from public.wellness_readiness
union all select 'wellness_checklist_ticks', count(*) from public.wellness_checklist_ticks
union all select 'wellness_routines', count(*) from public.wellness_routines
union all select 'wellness_recovery', count(*) from public.wellness_recovery
union all select 'wellness_share_consent', count(*) from public.wellness_share_consent
union all select 'wellbeing_checkins', count(*) from public.wellbeing_checkins
union all select 'ai_conversations', count(*) from public.ai_conversations;
```
Record the counts before and after applying. They must be identical. The migration contains no DELETE, UPDATE or TRUNCATE.

## 6. Who would lose direct access (counts only)
```sql
select
  count(*) filter (where p.date_of_birth is null) as unknown_dob,
  count(*) filter (where p.date_of_birth > current_date - interval '18 years') as under_18_by_dob,
  count(*) filter (where p.date_of_birth <= current_date - interval '18 years') as adult_by_dob
from public.profiles p;
```
An adult with an unknown date of birth is treated as not eligible, in the app and in the migration (fail closed). Record `unknown_dob` so support can expect enquiries.

## 7. Rollback compatibility
- `supabase/rollbacks/20261228000001_junior_feature_data_boundary.down.sql` drops only the seven `"<table>: adults only"` policies and the helper function, and touches no rows.
- Confirm after applying: re-running section 2 shows the original policies unchanged plus the seven new ones; after rollback, only the originals.

## 8. Actual production findings (Mon 2026-12-28, project `nzdejcuvqpebmcqahups`, "shiftup-platform")

Run read-only in the Supabase SQL editor by Claude through the owner's signed-in browser, under the owner's written authorisation. Only catalogue queries and aggregate counts were run. No customer row was read, and nothing was changed. These are **real production results**, not the synthetic database results used in earlier tests.

| Check | Finding |
|---|---|
| 1. Grants | On all seven tables, `anon`, `authenticated` and `service_role` each hold DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE (Supabase defaults). `anon` is blocked only by RLS and by policies being `TO authenticated`. |
| 2. RLS | RLS on for all seven, **not forced** on any. Exactly one policy per table, `PERMISSIVE ALL TO authenticated`, `USING` and `WITH CHECK` both `auth.uid() = user_id`. No coach, parent, admin or safeguarding session policy exists. |
| 3. Helper | `public.is_adult_for_features` does **not** exist, so the migration will create it. |
| 3. SECURITY DEFINER readers | `get_consented_readiness(p_club_id uuid, p_days integer)` and `get_wellbeing_aggregate(p_club_id uuid, p_weeks integer)`, both owned by `postgres`. Not forced RLS and `postgres` bypasses RLS, so the new restrictive policies do not affect them. |
| 4. Roles | `service_role` and `postgres` have `bypassrls = true`; `anon` and `authenticated` do not. Server-side admin-client reads are unaffected. |
| 5. Historical rows (counts) | `wellness_readiness` 2; `wellness_checklist_ticks`, `wellness_routines`, `wellness_recovery`, `wellness_share_consent`, `wellbeing_checkins`, `ai_conversations` all 0. Record again after any apply; they must match. |
| 6. Profiles by DOB | unknown 1, under 18 by DOB 0, adult by DOB 2 (3 profiles in total). |
| Extensions | `pg_stat_statements 1.11`, `pgcrypto 1.3`, `plpgsql 1.0`, `supabase_vault 0.3.1`, `uuid-ossp 1.1`. |

### Conclusions
- The migration's assumptions hold: only own-row policies exist, no non-adult session path depends on these tables, and the two aggregate functions are unaffected.
- A junior's own `authenticated` token can currently write directly to all seven tables, so the boundary migration is still needed.
- Blast radius today is very small: no under-18 profile, one unknown-DOB profile (which would lose direct session access, as designed), and 2 existing readiness rows.
- Section 7's rollback and the post-apply checks are unchanged. Not applied: the migration is **not** applied to production.

Not run: row-content queries, and any statement that changes data, grants, policies or functions.
