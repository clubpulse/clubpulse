// The Player Card migration, run against a scratch local Postgres with stand-in tables: a public Cricket CV is switched off
// the moment its owner stops being a known adult (becomes a junior, or their date of birth goes missing or under 18), and
// can never be switched on for someone who is not one. It never grants anything to anon.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const db = 'shiftup_cv_adults_test';
const migration = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261209000001_player_card.sql'), 'utf8');

function psql(database: string, sql: string): string {
  return execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A'], { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
}
let available = true;
try { execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', 'postgres', '-q', '-t', '-A', '-c', 'select 1'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch { available = false; }
const maybe = available ? describe : describe.skip;

const A = '00000000-0000-0000-0000-00000000000a'; // adult
const B = '00000000-0000-0000-0000-00000000000b'; // becomes a junior (club mark)
const C = '00000000-0000-0000-0000-00000000000c'; // loses their date of birth
const D = '00000000-0000-0000-0000-00000000000d'; // date of birth changed to under 18
const E = '00000000-0000-0000-0000-00000000000e'; // never had a date of birth
const pub = (id: string) => psql(db, `select is_public from cricket_cv_profiles where user_id='${id}'`).trim();

maybe('Cricket CV adults only, in the database', () => {
  jest.setTimeout(120000);
  beforeAll(() => {
    psql('postgres', `DROP DATABASE IF EXISTS ${db}`);
    psql('postgres', `CREATE DATABASE ${db}`);
    psql(db, `
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; ELSE ALTER ROLE service_role BYPASSRLS; END IF;
      END $$;
      CREATE TABLE profiles (id uuid primary key, date_of_birth date);
      CREATE TABLE club_members (id serial primary key, user_id uuid, is_junior boolean not null default false);
      CREATE TABLE community_profiles (user_id uuid primary key);
      CREATE TABLE community_notifications (id serial, kind text);
      CREATE TABLE cricket_cv_profiles (user_id uuid primary key, is_public boolean not null default false, updated_at timestamptz);
      CREATE TABLE cv_season_stats (id serial primary key, user_id uuid not null);
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.uid', true), '')::uuid $$;
      ALTER TABLE cricket_cv_profiles ENABLE ROW LEVEL SECURITY;
      ALTER TABLE cv_season_stats ENABLE ROW LEVEL SECURITY;
      CREATE POLICY "cricket_cv_profiles: own" ON cricket_cv_profiles FOR ALL TO authenticated USING (auth.uid() = user_id);
      CREATE POLICY "cv_season_stats: own" ON cv_season_stats FOR ALL TO authenticated USING (auth.uid() = user_id);
      INSERT INTO profiles VALUES ('${A}','1985-01-01'),('${B}','1985-01-01'),('${C}','1985-01-01'),('${D}','1985-01-01'),('${E}',NULL);
      INSERT INTO club_members (user_id) VALUES ('${A}'),('${B}'),('${C}'),('${D}'),('${E}');
      INSERT INTO cricket_cv_profiles VALUES ('${A}',true,now()),('${B}',true,now()),('${C}',true,now()),('${D}',true,now()),('${E}',true,now());
    `);
    psql(db, migration);
  });
  afterAll(() => { try { psql('postgres', `DROP DATABASE IF EXISTS ${db}`); } catch { /* best effort */ } });

  it('applying it switches off CVs that are public for someone who is not a known adult, and leaves adults alone', () => {
    expect(pub(A)).toBe('t');
    expect(pub(E)).toBe('f');
  });

  it('is not a known adult when any membership is junior, even if another is not', () => {
    const F = '00000000-0000-0000-0000-0000000000f2';
    psql(db, `INSERT INTO profiles VALUES ('${F}','1991-04-04'); INSERT INTO club_members (user_id, is_junior) VALUES ('${F}', false), ('${F}', true); INSERT INTO cricket_cv_profiles VALUES ('${F}', true, now())`);
    expect(psql(db, `select public.is_known_adult('${F}')`).trim()).toBe('f');
    expect(pub(F)).toBe('f');
  });

  it('switches a CV off the moment its owner is marked a junior', () => {
    expect(pub(B)).toBe('t');
    psql(db, `UPDATE club_members SET is_junior = true WHERE user_id='${B}'`);
    expect(pub(B)).toBe('f');
  });

  it('switches it off when the date of birth is removed or changed to under 18', () => {
    psql(db, `UPDATE profiles SET date_of_birth = NULL WHERE id='${C}'`);
    expect(pub(C)).toBe('f');
    const year = new Date().getUTCFullYear() - 10;
    psql(db, `UPDATE profiles SET date_of_birth = '${year}-03-03' WHERE id='${D}'`);
    expect(pub(D)).toBe('f');
  });

  it('does not touch an adult when something else on their rows changes', () => {
    psql(db, `UPDATE profiles SET date_of_birth = '1984-02-02' WHERE id='${A}'`);
    psql(db, `UPDATE club_members SET is_junior = false WHERE user_id='${A}'`);
    expect(pub(A)).toBe('t');
  });

  it('refuses to make a CV public again for someone who is not a known adult, whoever writes it', () => {
    psql(db, `UPDATE cricket_cv_profiles SET is_public = true WHERE user_id IN ('${B}','${C}','${D}','${E}')`);
    for (const id of [B, C, D, E]) expect(pub(id)).toBe('f');
    psql(db, `INSERT INTO profiles VALUES ('00000000-0000-0000-0000-0000000000f1', NULL); INSERT INTO cricket_cv_profiles VALUES ('00000000-0000-0000-0000-0000000000f1', true, now())`);
    expect(pub('00000000-0000-0000-0000-0000000000f1')).toBe('f');
  });

  it('lets a person who becomes a known adult again share once they choose to', () => {
    psql(db, `UPDATE profiles SET date_of_birth = '1990-01-01' WHERE id='${C}'`);
    expect(pub(C)).toBe('f'); // getting back to adult does not switch anything on by itself
    psql(db, `UPDATE cricket_cv_profiles SET is_public = true WHERE user_id='${C}'`);
    expect(pub(C)).toBe('t');
  });

  it('gives anon and signed-in users no way to call the age functions', () => {
    const rows = psql(db, `select has_function_privilege('anon','public.is_known_adult(uuid)','execute'), has_function_privilege('authenticated','public.is_known_adult(uuid)','execute'), has_function_privilege('anon','public.cricket_cv_hide_if_not_adult()','execute')`).trim();
    expect(rows).toBe('f|f|f');
  });
});
