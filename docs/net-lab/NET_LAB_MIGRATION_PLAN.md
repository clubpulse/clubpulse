# Net Lab pace migration plan

File: `supabase/migrations/20261228000010_net_lab_ball_pace.sql`. Rollback: `supabase/rollbacks/20261228000010_net_lab_ball_pace.down.sql`.

**Not applied anywhere.** Production (`nzdejcuvqpebmcqahups`) change needs explicit owner approval.

## What it does
- Adds nullable `net_lab_balls.ball_pace jsonb`.
- Adds a `NOT VALID` shape CHECK (object, numeric `lowKph`/`highKph` in 0..250, low <= high). `NOT VALID` means existing rows are not scanned or rejected.
- No data backfill. Existing rows stay NULL; `ball_speed_kph` is untouched.
- RLS is per row, so the new column falls under the existing `net_lab_balls` policies. No grants change.

## Safe deploy order (flag-gated)
The app reads and writes `ball_pace` only when `NET_LAB_PACE_STORED=true`, so either order is safe while the flag is off.
1. Merge PR order: #383, #385, #384, then the tracker contract v2 PR.
2. Deploy the app with the flag unset. Behaviour matches before, plus the wording changes.
3. Owner approves and applies the migration to production.
4. Verify: `select column_name, data_type, is_nullable from information_schema.columns where table_name='net_lab_balls' and column_name='ball_pace';` (expect jsonb, YES) and the constraint exists. Row counts unchanged.
5. Set `NET_LAB_PACE_STORED=true` and redeploy. (Secret/env change by owner; not done here.)
6. Optionally `ALTER TABLE ... VALIDATE CONSTRAINT net_lab_balls_ball_pace_shape;` once all rows are NULL or valid.

## Rollback
1. Unset `NET_LAB_PACE_STORED` and redeploy (app stops touching the column).
2. Apply the rollback SQL (drops the constraint and column only). Stored ranges are lost; the single `ball_speed_kph` remains.

## Risks
- Rolling back after ranges were stored discards them. Export `select id, ball_pace from net_lab_balls where ball_pace is not null` first if needed.
- Flag on without the column: reads fail. Always apply the migration first (checklist step 4).

## Flag stance
`NET_LAB_PACE_STORED` stays **disabled** (unset) until both are verified: (1) migration `20261228000010` applied and checked on the target database, and (2) the external tracker is confirmed to send the `pace` object (golden fixture `src/__tests__/fixtures/net-lab-pace-contract.json`). No production flag is changed by this work.
