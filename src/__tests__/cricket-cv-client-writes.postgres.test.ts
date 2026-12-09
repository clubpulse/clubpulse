// A signed-in client can no longer write the Cricket CV tables straight through the database API: every write has to come
// through our server routes (two-step check, adults-only rule). Run against a scratch local Postgres with the original
// policies from the Cricket CV migration, then the Player Card migration on top. Reads for the owner and for public CVs
// still work, and the service role (what the server uses) can still write.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const db = 'shiftup_cv_writes_test';
const migration = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261209000001_player_card.sql'), 'utf8');

function run(database: string, sql: string): { ok: boolean; out: string } {
  try { return { ok: true, out: execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A'], { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: String((e as { stderr?: string }).stderr ?? e) }; }
}
let available = true;
try { execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', 'postgres', '-q', '-t', '-A', '-c', 'select 1'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch { available = false; }
const maybe = available ? describe : describe.skip;

const ME = '00000000-0000-0000-0000-0000000000a1';
const OTHER = '00000000-0000-0000-0000-0000000000a2';
const asClient = (sql: string) => run(db, `SET app.uid = '${ME}'; SET ROLE authenticated; ${sql}`);
const asAnon = (sql: string) => run(db, `SET ROLE anon; ${sql}`);
const asServer = (sql: string) => run(db, `SET ROLE service_role; ${sql}`);

maybe('Cricket CV tables: no direct client writes', () => {
  jest.setTimeout(120000);
  beforeAll(() => {
    run('postgres', `DROP DATABASE IF EXISTS ${db}`);
    expect(run('postgres', `CREATE DATABASE ${db}`).ok).toBe(true);
    const setup = run(db, `
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; ELSE ALTER ROLE service_role BYPASSRLS; END IF;
      END $$;
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.uid', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
      CREATE TABLE profiles (id uuid primary key, date_of_birth date);
      CREATE TABLE club_members (id serial primary key, user_id uuid, is_junior boolean not null default false);
      CREATE TABLE community_profiles (user_id uuid primary key);
      CREATE TABLE community_notifications (id serial, kind text);
      CREATE TABLE cricket_cv_profiles (id uuid primary key default gen_random_uuid(), user_id uuid unique not null, is_public boolean not null default false, tagline text, updated_at timestamptz);
      CREATE TABLE cv_season_stats (id uuid primary key default gen_random_uuid(), user_id uuid not null, season int not null, club_name text not null);
      ALTER TABLE cricket_cv_profiles ENABLE ROW LEVEL SECURITY;
      ALTER TABLE cv_season_stats ENABLE ROW LEVEL SECURITY;
      -- The policies as the original Cricket CV migration made them
      CREATE POLICY "cricket_cv_profiles: own" ON cricket_cv_profiles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
      CREATE POLICY "cricket_cv_profiles: public read" ON cricket_cv_profiles FOR SELECT TO anon, authenticated USING (is_public = TRUE);
      CREATE POLICY "cv_season_stats: own" ON cv_season_stats FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
      CREATE POLICY "cv_season_stats: public read" ON cv_season_stats FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM cricket_cv_profiles p WHERE p.user_id = cv_season_stats.user_id AND p.is_public = TRUE));
      -- Supabase's default table grants
      GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
      GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
      INSERT INTO profiles VALUES ('${ME}','1985-01-01'),('${OTHER}','1985-01-01');
      INSERT INTO cricket_cv_profiles (user_id, is_public, tagline) VALUES ('${ME}', false, 'mine'), ('${OTHER}', true, 'public one');
      INSERT INTO cv_season_stats (user_id, season, club_name) VALUES ('${ME}', 2025, 'Riverside CC'), ('${OTHER}', 2025, 'Hilltop CC');
    `);
    expect(setup.ok).toBe(true);
    const applied = run(db, migration);
    expect(applied.ok).toBe(true);
  });
  afterAll(() => { run('postgres', `DROP DATABASE IF EXISTS ${db}`); });

  it('before the migration a signed-in client could write (this is the gap), which is why the policies are replaced', () => {
    expect(migration).toContain('DROP POLICY IF EXISTS "cricket_cv_profiles: own" ON cricket_cv_profiles');
    expect(migration).toContain('DROP POLICY IF EXISTS "cv_season_stats: own" ON cv_season_stats');
  });

  it.each([
    ['insert a profile', `INSERT INTO cricket_cv_profiles (user_id, tagline) VALUES ('${ME}', 'x') ON CONFLICT DO NOTHING`],
    ['update their own profile', `UPDATE cricket_cv_profiles SET tagline = 'unchecked words' WHERE user_id = '${ME}'`],
    ['make their own CV public', `UPDATE cricket_cv_profiles SET is_public = true WHERE user_id = '${ME}'`],
    ['delete their own profile', `DELETE FROM cricket_cv_profiles WHERE user_id = '${ME}'`],
    ['insert a season', `INSERT INTO cv_season_stats (user_id, season, club_name) VALUES ('${ME}', 2026, 'Unchecked CC')`],
    ['update their own season', `UPDATE cv_season_stats SET club_name = 'Unchecked CC' WHERE user_id = '${ME}'`],
    ['delete their own season', `DELETE FROM cv_season_stats WHERE user_id = '${ME}'`],
  ])('refuses an authenticated client trying to %s', (_name, sql) => {
    const r = asClient(sql);
    expect(r.ok).toBe(false);
    expect(r.out).toMatch(/permission denied/i);
  });

  it('refuses anon writes too', () => {
    expect(asAnon(`UPDATE cricket_cv_profiles SET tagline = 'x'`).ok).toBe(false);
    expect(asAnon(`INSERT INTO cv_season_stats (user_id, season, club_name) VALUES ('${ME}', 2026, 'x')`).ok).toBe(false);
  });

  it('leaves the stored rows exactly as they were', () => {
    expect(run(db, `select tagline from cricket_cv_profiles where user_id='${ME}'`).out.trim()).toBe('mine');
    expect(run(db, `select club_name from cv_season_stats where user_id='${ME}'`).out.trim()).toBe('Riverside CC');
  });

  it('still lets the owner read their own CV and seasons, and anyone read a public CV', () => {
    expect(asClient(`select tagline from cricket_cv_profiles where user_id='${ME}'`).out.trim()).toBe('mine');
    expect(asClient(`select club_name from cv_season_stats where user_id='${ME}'`).out.trim()).toBe('Riverside CC');
    expect(asAnon(`select tagline from cricket_cv_profiles where user_id='${OTHER}'`).out.trim()).toBe('public one');
    expect(asAnon(`select club_name from cv_season_stats where user_id='${OTHER}'`).out.trim()).toBe('Hilltop CC');
  });

  it('does not show a client someone else\'s private CV', () => {
    run(db, `UPDATE cricket_cv_profiles SET is_public = false WHERE user_id='${OTHER}'`);
    expect(asClient(`select count(*) from cricket_cv_profiles where user_id='${OTHER}'`).out.trim()).toBe('0');
    run(db, `UPDATE cricket_cv_profiles SET is_public = true WHERE user_id='${OTHER}'`);
  });

  it('still lets the server (service role) write, so the app routes keep working', () => {
    expect(asServer(`UPDATE cricket_cv_profiles SET tagline = 'checked words' WHERE user_id = '${ME}'`).ok).toBe(true);
    expect(asServer(`INSERT INTO cv_season_stats (user_id, season, club_name) VALUES ('${ME}', 2026, 'Riverside CC')`).ok).toBe(true);
    expect(asServer(`DELETE FROM cv_season_stats WHERE user_id = '${ME}' AND season = 2026`).ok).toBe(true);
    expect(run(db, `select tagline from cricket_cv_profiles where user_id='${ME}'`).out.trim()).toBe('checked words');
  });
});
