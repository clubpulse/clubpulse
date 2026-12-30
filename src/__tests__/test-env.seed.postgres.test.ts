// The synthetic scenarios for the isolated test environment, checked against real Postgres with every repo migration applied.
// This proves the seed and reset SQL match the real schema. It does not prove a running Supabase stack (see AUTHENTICATED_TEST_ENVIRONMENT.md).
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const db = 'shiftup_seed_scenarios_test';
const run = (database: string, args: string[], input?: string): string =>
  execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', '-At', ...args], { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
const file = (...p: string[]) => fs.readFileSync(path.join(root, ...p), 'utf8');
const q = (sql: string) => run(db, ['-c', sql]).trim();

const people = ['adult.new', 'adult.established', 'adult.paid-off', 'adult.independent', 'junior.consented', 'junior.young', 'junior.pending', 'junior.unknown-age', 'coach', 'parent', 'club.admin'];

describe('synthetic test-environment scenarios (real Postgres)', () => {
  jest.setTimeout(240000);

  beforeAll(() => {
    run('postgres', ['-c', `DROP DATABASE IF EXISTS ${db} WITH (FORCE)`]);
    run('postgres', ['-c', `CREATE DATABASE ${db}`]);
    run(db, [], file('src/__tests__/sql/auth-storage-stub.sql'));
    run(db, [], file('test-env/supabase/baseline.sql'));
    const dir = path.join(root, 'supabase/migrations');
    for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) run(db, [], fs.readFileSync(path.join(dir, name), 'utf8'));
    run(db, [], file('test-env/supabase/after-migrations.sql'));
    // The sign-up service makes these in a real stack. Here the stand-in auth.users table does.
    for (const p of people) q(`INSERT INTO auth.users (email) VALUES ('${p}@example.test')`);
  });

  it('the baseline stands in for the objects production holds outside the migrations', () => {
    expect(file('test-env/supabase/baseline.sql')).toContain('public.profiles');
  });

  it('seeds every scenario, and seeding twice changes nothing', () => {
    run(db, [], file('test-env/seed/scenarios.sql'));
    const snapshot = () => q(`SELECT (SELECT count(*) FROM analysis_results), (SELECT count(*) FROM technique_sessions), (SELECT count(*) FROM coaching_bookings), (SELECT count(*) FROM club_members), (SELECT count(*) FROM consent_records), (SELECT count(*) FROM profiles)`);
    const first = snapshot();
    run(db, [], file('test-env/seed/scenarios.sql'));
    expect(snapshot()).toBe(first);
    expect(first).toBe('40|10|3|9|2|11');
  });

  it('builds the age and consent cases the safeguarding rules need', () => {
    const dob = (e: string) => q(`SELECT coalesce(date_of_birth::text, 'none') FROM profiles WHERE email = '${e}@example.test'`);
    expect(dob('junior.unknown-age')).toBe('none');
    expect(q(`SELECT is_junior FROM club_members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = 'junior.consented@example.test'`)).toBe('t');
    expect(q(`SELECT count(*) FROM consent_records c JOIN child_profiles p ON p.id = c.child_id JOIN auth.users u ON u.id = p.linked_user_id WHERE u.email = 'junior.consented@example.test' AND c.action = 'granted'`)).toBe('1');
    // The pending junior has no parent link and no consent
    expect(q(`SELECT count(*) FROM child_profiles p JOIN auth.users u ON u.id = p.linked_user_id WHERE u.email = 'junior.pending@example.test'`)).toBe('0');
    // No unknown-age person has a club row that could mark them adult
    expect(q(`SELECT count(*) FROM club_members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = 'junior.unknown-age@example.test'`)).toBe('0');
  });

  it('keeps the true analysis total above the 30 the Home assessment uses, with every clip tied to a session', () => {
    expect(q(`SELECT count(*) FROM analysis_results WHERE session_id IS NULL`)).toBe('0');
    expect(Number(q(`SELECT count(*) FROM analysis_results`))).toBeGreaterThan(30);
  });

  it('uses only synthetic people and a fixed synthetic club', () => {
    expect(q(`SELECT count(*) FROM auth.users WHERE email NOT LIKE '%@example.test'`)).toBe('0');
    expect(q(`SELECT name FROM clubs WHERE id = '7e570000-0000-4000-8000-000000000001'`)).toBe('Test Park Cricket Club');
  });

  it('resets to empty and can be seeded again', () => {
    run(db, [], file('test-env/seed/reset.sql'));
    expect(q(`SELECT (SELECT count(*) FROM analysis_results) + (SELECT count(*) FROM coaching_bookings) + (SELECT count(*) FROM club_members) + (SELECT count(*) FROM clubs WHERE id = '7e570000-0000-4000-8000-000000000001') + (SELECT count(*) FROM consent_records) + (SELECT count(*) FROM profiles)`)).toBe('0');
    run(db, [], file('test-env/seed/scenarios.sql'));
    expect(q(`SELECT count(*) FROM analysis_results`)).toBe('40');
  });
});
