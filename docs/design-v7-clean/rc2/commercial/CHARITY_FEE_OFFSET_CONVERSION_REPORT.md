# RC2-A: charity and club fee-offset conversion defaults

Decision: standard, charity default and club fee-offset default are all **100 Scores = GBP 1**; every explicit club override is preserved; historical valuations are untouched. No global constant replacement was made.

## Audit of every default and fallback (SQL, TypeScript, API, UI)

| Location | Before | After | Notes |
|---|---|---|---|
| `charity_settings.scores_per_pound` column default (`20261111000001`) | 500 | **100** via `20261229000003` (local, not applied) | Only affects an INSERT that omits the column; the app always sends it |
| `club_fee_settings.scores_per_pound` column default (`20261111000001`) | 500 | **100** via `20261229000003` | As above |
| `getCharitySettings` fallback when a club has no row (`src/lib/actions/charity.ts`) | **1000** | `SCORES_PER_GBP` (100) | Real conflict, fixed. Display only: with no row `donate_to_charity` returns `donations_disabled` |
| Charity page fallback (`src/app/(dashboard)/charity/page.tsx`) | `SCORES_PER_GBP` | unchanged | Already correct |
| Admin charity settings fallback and form prefill (`.../charity/actions.ts`, `.../charity/page.tsx`) | `SCORES_PER_GBP` | unchanged | Already correct |
| Fee-offset settings form prefill (`FeeSettingsForm.tsx`) | `SCORES_PER_GBP` | unchanged | Already correct |
| Fee-offset status (`src/lib/actions/fee-offsets.ts`) | No fallback: no row means "not configured" | unchanged | Correct |
| `donate_to_charity`, `apply_fee_offset` RPCs | Read the stored row; no hard-coded rate | unchanged | Verified on scratch Postgres |
| Original column defaults in `20261024000016` and `20261024000021` | 1000 | superseded by `20261111000001`, then by `20261229000003` | History, not edited |
| `src/lib/awin/index.ts` (50 per GBP 1 commission) | n/a | unchanged | An earning rate, not a conversion |

## Can the database tell an inherited default from an explicit override? **No.**
- `scores_per_pound` is `INTEGER NOT NULL` with a default; there is no override flag, nullable column or history.
- Rows are written only by the club admin forms through an upsert that **always sends the number** (prefilled with the standard rate if none existed). A stored 500 may be a deliberate choice, a form default saved untouched, or a former 1000 that `20261111000001` converted. A stored 100 or any other value may equally be deliberate.
- Therefore **no existing row is changed**. `20261229000003` changes only the two column defaults. Verified on scratch Postgres: checksums of both tables identical before and after; overrides 250, 500, 750 and 100 survived; a row inserted without the column now gets 100.

## Owner reconciliation (read-only first; no automatic change)
1. Distribution: `SELECT scores_per_pound, count(*) FROM charity_settings GROUP BY 1 ORDER BY 2 DESC;` and the same for `club_fee_settings`.
2. Rows still at 500 are the ones that may be inherited: `SELECT club_id, scores_per_pound, updated_at FROM charity_settings WHERE scores_per_pound = 500;` For each such club, the owner (or club admin) confirms whether 500 was intended. Rows at 1000 should not exist after `20261111000001`; report any.
3. Where a club confirms it wants the standard rate, the club admin sets it through the existing form (the club's own act; historical donations and offsets keep the pence value stored at the time). If the owner instead wants a bulk reset for named clubs, the proposed statement is below and **must not run without a per-club owner decision and a backup**:
```sql
-- PROPOSAL ONLY. Requires an explicit list of club ids the owner has confirmed.
-- UPDATE public.charity_settings SET scores_per_pound = 100, updated_at = now() WHERE club_id = ANY ($confirmed_club_ids) AND scores_per_pound = 500;
```
4. Effect to explain to clubs: moving from 500 to 100 makes each Score worth five times as much pound value for donations and fee offsets (GBP 1 now needs 100 Scores, not 500), so it raises the club's cost per Score donated. Historical donations and fee offsets are not revalued.

## Items for the age-eligibility owner (RC2-B)
`donateToCharity` and `applyFeeOffset` are adult-designated actions; RC2-B owns the guard lines. This stream changed only the fallback line in `charity.ts`. Observation for RC2-B: `adminUpdateCharitySettings`, `adminAddCharity` and `adminToggleCharity` call only `requireUser()` (no explicit club-admin check in the action); the table's RLS "admin write" policy is the only barrier and was not re-tested here.

## Tests
`src/__tests__/rc2-charity-fee-offset-defaults.test.ts` (9 tests): no-row fallback equals the standard rate; a stored override is returned as stored; the migration contains only the two default changes and no UPDATE, DELETE, INSERT, DROP or TRUNCATE; five source files carry no literal 500 or 1000 rate.
