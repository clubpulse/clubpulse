import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const db = 'shiftup_view_rls_test';
const migrations = path.join(root, 'supabase/migrations');
const bootstrap = path.join(__dirname, 'sql/view-rls-bootstrap.sql');
const assertions = path.join(__dirname, 'sql/view-rls.sql');
const baselineAssertions = path.join(__dirname, 'sql/action-baseline-rls.sql');
const followUp = '20261125000001_view_rls_followup.sql';
// Migrations after the follow-up that are allowed to redefine the locked views, and are checked above.
const viewRedefiners = ['20261130000002_age_verification_followup.sql'];

function psql(database: string, args: string[]) {
  const command = ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q'];
  const fileAt = args.indexOf('-f');
  // Read the SQL as the test user and pass it on stdin. The postgres account
  // cannot open files in a private CI checkout.
  if (fileAt >= 0) {
    const sql = fs.readFileSync(args[fileAt + 1], 'utf8');
    execFileSync('sudo', command, { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return;
  }
  execFileSync('sudo', [...command, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function migrationFiles(): string[] {
  return fs.readdirSync(migrations).filter((name) => name.endsWith('.sql')).sort();
}

describe('view RLS against local Postgres', () => {
  jest.setTimeout(180000);

  it('does not let a later migration hand the locked views back to anon', () => {
    const files = migrationFiles();
    const followUpAt = files.indexOf(followUp);
    expect(followUpAt).toBeGreaterThanOrEqual(0);
    for (const name of files.slice(followUpAt + 1)) {
      const sql = fs.readFileSync(path.join(migrations, name), 'utf8');
      const grants = sql.split(';').filter((statement) => /^\s*GRANT\b/i.test(statement));
      for (const grant of grants) expect(grant).not.toMatch(/\b(anon|PUBLIC)\b/);
      if (viewRedefiners.includes(name)) {
        // These migrations may redefine the two views (to leave out unconfirmed people), but only if they keep the lock:
        // owner-run views, no access for anon or PUBLIC, and no switch to security_invoker.
        for (const view of ['public_profile_cards', 'club_scores_leaderboard']) {
          expect(sql).toMatch(new RegExp(`REVOKE ALL ON public\\.${view} FROM PUBLIC, anon`, 'i'));
          expect(sql).toMatch(new RegExp(`GRANT SELECT ON public\\.${view} TO authenticated, service_role`, 'i'));
        }
        expect(sql).not.toMatch(/security_invoker\s*=\s*(true|on)\b/i);
        continue;
      }
      expect(sql).not.toMatch(/public_profile_cards|club_scores_leaderboard|security_invoker/i);
    }
  });

  it('applies the repo migrations and checks cards, the leaderboard, and admin functions', async () => {
    psql('postgres', ['-c', `DROP DATABASE IF EXISTS ${db} WITH (FORCE)`]);
    psql('postgres', ['-c', `CREATE DATABASE ${db}`]);
    psql(db, ['-f', bootstrap]);

    const files = migrationFiles();
    const followUpAt = files.indexOf(followUp);
    expect(followUpAt).toBeGreaterThanOrEqual(0);
    for (const name of files) psql(db, ['-f', path.join(migrations, name)]);

    // A later broad grant must not put anon back on these views. Applying the follow-up again restores
    // those grants. That file still contains the old resolve_pitch_votes body, so every migration after
    // it has to be applied again or the replay puts the double-payout function back.
    psql(db, ['-c', 'GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role']);
    psql(db, ['-f', path.join(migrations, followUp)]);
    for (const name of files.slice(followUpAt + 1)) psql(db, ['-f', path.join(migrations, name)]);
    psql(db, ['-f', assertions]);
    psql(db, ['-f', baselineAssertions]);
    await assertClipLimitSerialises(db);
  });
});

function psqlValue(database: string, sql: string): string {
  return execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-tA', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8' }).trim();
}

function psqlScript(database: string, sql: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk: Buffer) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.stdin.end(sql);
  });
}

async function waitFor(probe: () => boolean, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (probe()) return true;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return false;
}

/** The fifth and sixth clip start together. The sixth must wait on the baseline row, then be refused. */
async function assertClipLimitSerialises(database: string) {
  const raceId = 'b1111111-0000-0000-0000-0000000000bb';
  const owner = '11111111-1111-1111-1111-111111111111';
  psql(database, ['-c', `DELETE FROM public.action_baselines WHERE user_id = '${owner}' AND hand = 'left'`]);
  psql(database, ['-c', `INSERT INTO public.action_baselines (id, user_id, hand) VALUES ('${raceId}', '${owner}', 'left')`]);
  psql(database, ['-c', `INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) SELECT '${raceId}', '${owner}', jsonb_build_object('n', g) FROM generate_series(1, 4) AS g`]);

  const holder = psqlScript(database, `BEGIN;
INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES ('${raceId}', '${owner}', '{"n":5}');
SELECT pg_sleep(4);
COMMIT;
`);
  const asleep = await waitFor(() => psqlValue(database, `SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND state = 'active' AND query LIKE '%pg_sleep(%'`) === '1', 5000);
  expect(asleep).toBe(true);

  const raced = psqlScript(database, `INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES ('${raceId}', '${owner}', '{"n":6}');`);
  const waiting = await waitFor(() => psqlValue(database, `SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND wait_event_type = 'Lock' AND query LIKE '%${raceId}%'`) === '1', 3000);
  const [held, second] = await Promise.all([holder, raced]);
  expect({ waiting, holder: held.code, raced: second.code, error: second.stderr }).toEqual({
    waiting: true,
    holder: 0,
    raced: expect.any(Number),
    error: expect.stringMatching(/at most 5 clips/),
  });
  expect(second.code).not.toBe(0);
  expect(psqlValue(database, `SELECT count(*) FROM public.action_baseline_clips WHERE baseline_id = '${raceId}'`)).toBe('5');
}
