// Applies every repository migration on a scratch local Postgres, then checks analysis-stills reads.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const db = 'shiftup_analysis_stills_test';
const migrations = path.join(root, 'supabase/migrations');
const bootstrap = path.join(__dirname, 'sql/view-rls-bootstrap.sql');
const assertions = path.join(__dirname, 'sql/analysis-stills-rls.sql');

function psql(database: string, args: string[]) {
  const command = ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q'];
  const fileAt = args.indexOf('-f');
  if (fileAt >= 0) {
    const sql = fs.readFileSync(args[fileAt + 1], 'utf8');
    execFileSync('sudo', command, { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return;
  }
  execFileSync('sudo', [...command, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

let available = true;
try { execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', 'postgres', '-q', '-t', '-A', '-c', 'select 1'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch { available = false; }
const maybe = available ? describe : describe.skip;

maybe('analysis stills RLS against local Postgres', () => {
  jest.setTimeout(180000);

  it('lets players, consenting parents and coaches of adults read stills, and refuses junior reads without consent', () => {
    psql('postgres', ['-c', `DROP DATABASE IF EXISTS ${db} WITH (FORCE)`]);
    psql('postgres', ['-c', `CREATE DATABASE ${db}`]);
    psql(db, ['-f', bootstrap]);
    const files = fs.readdirSync(migrations).filter((name) => name.endsWith('.sql')).sort();
    expect(files).toContain('20261231000001_analysis_stills_coach_photo_consent.sql');
    for (const name of files) psql(db, ['-f', path.join(migrations, name)]);
    psql(db, ['-f', assertions]);
  });
});
