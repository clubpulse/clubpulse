# Migration version repair (production `schema_migrations`)

Status: **plan only. Nothing here has been run, and nothing in this document should be run against production until it has been reviewed and a backup taken.**
Owner of the run: the person applying production migrations. Production project: `nzdejcuvqpebmcqahups`. Never staging.

## Why this is needed

Production's `supabase_migrations.schema_migrations` records the migrations applied since 9 December under version numbers that are the time they were
applied (for example `20261216152643`), not the version in the repo filename (`20261216000001`). Three rows also carry the filename's version in their
`name`. The Supabase CLI matches local files to remote rows by **version only**, so every one of these shows as "remote only" plus "local only", and
`supabase db push` would try to apply them again. The SQL itself is already in production. Only the bookkeeping is wrong.

Rows older than `20261209000001` use the repo versions and need nothing.

## Mapping: production row to repo file

Production versions and names are as read from production by the project owner on 16 December. Repo files are on `main` (at `aad99e80`).

| # | Production version | Production name | Repo file (version is the filename prefix) | Action |
|---|---|---|---|---|
| 1 | `20261209000001` | `player_card` | `20261209000001_player_card.sql` | none, already matches |
| 2 | `20261211144755` | `20261211000001_academy_refine` | `20261211000001_academy_refine.sql` | move to `20261211000001` |
| 3 | `20261211215742` | `20261211000002_net_lab` | `20261211000002_net_lab.sql` | move to `20261211000002` |
| 4 | `20261213145109` | `v6_square_marketplace` | `20261213000001_v6_square_marketplace.sql` | move to `20261213000001` |
| 5 | `20261213165040` | `20261214000001_upload_consents` | `20261214000001_upload_consents.sql` | move to `20261214000001` |
| 6 | `20261214131813` | `upload_consents_server_only` | `20261214000002_upload_consents_server_only.sql` | move to `20261214000002` |
| 7 | `20261214131818` | `coach_pricing_server_write` | `20261214000003_coach_pricing_server_write.sql` | move to `20261214000003` |
| 8 | `20261216145323` | `protect_profile_role` | `20261215000001_protect_profile_role.sql` | move to `20261215000001` |
| 9 | `20261216145336` | `refund_failed_status` | `20261215000002_refund_failed_status.sql` | move to `20261215000002` |
| 10 | `20261216145343` | `payment_claims` | `20261215000003_payment_claims.sql` | move to `20261215000003` |
| 11 | `20261216152643` | `academy_wellness_v1` | `20261216000001_academy_wellness_v1.sql` | move to `20261216000001` |
| 12 | `20261216152649` | `icons_by_name` | `20261216000002_icons_by_name.sql` | move to `20261216000002` |

Rows 8 to 10 are the migrations from PR #300 and rows 11 and 12 are from PR #314. Eleven rows move, one already matches.

### How the match was made

By name, and by what each repo file is for (read from the file's own header comment). The name is the discriminator: all twelve production names resolve to exactly
one repo file once the leading `YYYYMMDD000N_` is ignored. I did **not** have read access to production, so the production `statements` column was not compared with
the repo SQL. The reviewer should confirm that with the query in "Pre-flight, step 3" before running anything.

### Things that do not line up (flags)

* **On production with no repo file: none.** All twelve map.
* **In the repo and not on production: `20261215000004_netlab_contest.sql` and `20261215000005_netlab_batting_hand.sql`.** These are the Net Lab migrations in PRs #311 and #312,
  not merged yet, so they are expected to be absent. Filenames are kept as they are.
* **Ordering.** The Net Lab versions (`20261215000004`, `20261215000005`) sort *below* the already-applied `20261216000001` and `20261216000002`. The CLI treats that as out of
  order and refuses a plain `db push`. At merge, apply them with `--include-all` after this repair (see "After the repair: Net Lab").
* **Cosmetic names.** Rows 2, 3 and 5 keep a `name` that starts with the version (for example `20261214000001_upload_consents`). The SQL route below leaves names as they are,
  as asked. Nothing reads `name` for matching, so this is harmless. If you want them tidy, the `supabase migration repair` route (below) rewrites names from the repo files.
* I could not check that every file older than `20261209000001` has a production row with the same version. The reconciliation query below will show any difference.

## Before anything

1. Take a production backup and note its id here: `______________________`.
2. Confirm the project ref is production: `nzdejcuvqpebmcqahups`.
3. Run this and the transaction as a role that owns or can write `supabase_migrations.schema_migrations` (the `postgres` role in the SQL editor).

## Pre-flight (read only)

1. The rows that will move, and nothing else matching their versions:

```sql
SELECT version, name, array_length(statements, 1) AS statements
FROM supabase_migrations.schema_migrations
WHERE version >= '20261209000000'
ORDER BY version;
```

Expected: exactly the twelve rows in the table above (versions and names as listed), and no row with a version in the "move to" column.

2. No target version is already present:

```sql
SELECT version FROM supabase_migrations.schema_migrations
WHERE version IN ('20261211000001','20261211000002','20261213000001','20261214000001','20261214000002','20261214000003',
                  '20261215000001','20261215000002','20261215000003','20261216000001','20261216000002');
```

Expected: no rows.

3. Optional but recommended: confirm the stored SQL is the repo SQL. For each moving row, compare the first statement and the statement count with the repo file:

```sql
SELECT version, name, array_length(statements, 1) AS statements, left(statements[1], 160) AS first_statement
FROM supabase_migrations.schema_migrations
WHERE version IN ('20261211144755','20261211215742','20261213145109','20261213165040','20261214131813','20261214131818',
                  '20261216145323','20261216145336','20261216145343','20261216152643','20261216152649')
ORDER BY version;
```

If any row's SQL is not what the repo file contains, stop and tell the project owner: that migration is not what the repo says it is, and renumbering it would hide that.

## The repair: one transaction (SQL route)

Use this **or** the CLI route below, never both. This route changes only `version`; `name` and `statements` are left exactly as they are.

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE supabase_migrations.schema_migrations IN EXCLUSIVE MODE;

CREATE TEMP TABLE _repair (
  old_version text PRIMARY KEY,
  new_version text NOT NULL UNIQUE,
  expected_name text NOT NULL
) ON COMMIT DROP;

INSERT INTO _repair (old_version, new_version, expected_name) VALUES
  ('20261211144755', '20261211000001', '20261211000001_academy_refine'),
  ('20261211215742', '20261211000002', '20261211000002_net_lab'),
  ('20261213145109', '20261213000001', 'v6_square_marketplace'),
  ('20261213165040', '20261214000001', '20261214000001_upload_consents'),
  ('20261214131813', '20261214000002', 'upload_consents_server_only'),
  ('20261214131818', '20261214000003', 'coach_pricing_server_write'),
  ('20261216145323', '20261215000001', 'protect_profile_role'),
  ('20261216145336', '20261215000002', 'refund_failed_status'),
  ('20261216145343', '20261215000003', 'payment_claims'),
  ('20261216152643', '20261216000001', 'academy_wellness_v1'),
  ('20261216152649', '20261216000002', 'icons_by_name');

-- Guard 1: every row to move exists under exactly the name we expect, and no target version is taken.
DO $$
DECLARE found int; clash int;
BEGIN
  SELECT count(*) INTO found
    FROM supabase_migrations.schema_migrations s
    JOIN _repair r ON r.old_version = s.version AND r.expected_name = s.name;
  IF found <> 11 THEN RAISE EXCEPTION 'expected 11 production rows to move, found %', found; END IF;
  SELECT count(*) INTO clash
    FROM supabase_migrations.schema_migrations s
    JOIN _repair r ON r.new_version = s.version;
  IF clash <> 0 THEN RAISE EXCEPTION 'a target version already exists (% rows)', clash; END IF;
END $$;

UPDATE supabase_migrations.schema_migrations s
   SET version = r.new_version
  FROM _repair r
 WHERE s.version = r.old_version
   AND s.name = r.expected_name;

-- Guard 2: afterwards every new version is present under its name and no old version is left.
DO $$
DECLARE ok int; stale int;
BEGIN
  SELECT count(*) INTO ok
    FROM supabase_migrations.schema_migrations s
    JOIN _repair r ON r.new_version = s.version AND r.expected_name = s.name;
  SELECT count(*) INTO stale
    FROM supabase_migrations.schema_migrations s
    JOIN _repair r ON r.old_version = s.version;
  IF ok <> 11 OR stale <> 0 THEN RAISE EXCEPTION 'repair did not land cleanly (ok=%, stale=%)', ok, stale; END IF;
END $$;

COMMIT;
```

If either guard fires the transaction aborts and nothing changes. Check the output, then `ROLLBACK;` if the session is still open.

## The same repair with the CLI (alternative route)

Run from a clone of `main`, linked to production (`supabase link --project-ref nzdejcuvqpebmcqahups`). The CLI removes each old row, then re-inserts the repo version taking
the **name and statements from the local file**, so row names become the repo names (this is the tidy-up route). Use it instead of the SQL above, not as well as it.

```sh
supabase migration repair --status reverted \
  20261211144755 20261211215742 20261213145109 20261213165040 20261214131813 20261214131818 \
  20261216145323 20261216145336 20261216145343 20261216152643 20261216152649 --linked

supabase migration repair --status applied \
  20261211000001 20261211000002 20261213000001 20261214000001 20261214000002 20261214000003 \
  20261215000001 20261215000002 20261215000003 20261216000001 20261216000002 --linked
```

Neither command runs any migration SQL; `repair` only edits the history table.

## Verify

1. The history now matches the repo, both ways (expect zero rows from each):

```sql
WITH repo(version) AS (VALUES
  ('20261209000001'),('20261211000001'),('20261211000002'),('20261213000001'),('20261214000001'),('20261214000002'),
  ('20261214000003'),('20261215000001'),('20261215000002'),('20261215000003'),('20261216000001'),('20261216000002'))
SELECT 'in repo, not in production' AS problem, version FROM repo
  WHERE version NOT IN (SELECT version FROM supabase_migrations.schema_migrations)
UNION ALL
SELECT 'in production, not in repo', version FROM supabase_migrations.schema_migrations
  WHERE version >= '20261209000000' AND version NOT IN (SELECT version FROM repo);
```

2. The rows, in order:

```sql
SELECT version, name FROM supabase_migrations.schema_migrations WHERE version >= '20261209000000' ORDER BY version;
```

Expected: twelve rows, versions `20261209000001`, `20261211000001`, `20261211000002`, `20261213000001`, `20261214000001`, `20261214000002`, `20261214000003`,
`20261215000001`, `20261215000002`, `20261215000003`, `20261216000001`, `20261216000002`.

3. From a clone of `main`:

```sh
supabase migration list --linked
```

Expected: Local and Remote columns identical for every row. A branch carrying the Net Lab files shows only `20261215000004` and `20261215000005` as local only.

## After the repair: Net Lab

PRs #311 and #312 add `20261215000004_netlab_contest.sql` and `20261215000005_netlab_batting_hand.sql`. Keep the filenames. They sort below the applied `20261216...` rows, so after the repair, at merge:

```sh
supabase db push --linked --include-all --dry-run    # should list exactly those two, in order
supabase db push --linked --include-all              # after a fresh backup
```

Applying them through the CLI from the repo files records the repo versions, so the history stays aligned.

## Rollback

The repair only edits history rows, so it can be reversed by the same transaction with the pairs swapped (`old_version` and `new_version` exchanged in `_repair`). If the transaction
committed and something looks wrong, run that, then restore from the backup only if the table itself is damaged. If the CLI route was used, the original rows (with their old names
and statements) are only in the backup.

## Keeping it aligned

Apply production migrations only from the repo files (`supabase db push` or `supabase migration up`), after review and a backup. The dashboard SQL editor and tools that
apply SQL directly stamp the time of the run as the version, which is what caused this.
