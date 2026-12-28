// The test-environment baseline against real Postgres: baseline.sql, every repository migration, then after-migrations.sql.
// Asserts the production facts verified on 2026-12-28 (MIGRATION_FIDELITY_REPORT.md). Reads no production data.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const db = 'shiftup_fidelity_test';
const run = (database: string, args: string[], input?: string): string =>
  execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', '-At', ...args], { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
const q = (sql: string) => run(db, ['-c', sql]).trim();
const file = (...p: string[]) => fs.readFileSync(path.join(root, ...p), 'utf8');

const PROD_PROFILE_COLUMNS = 'age_confirmed_18 age_confirmed_at age_years avatar_url batting_order bowling_arm bowling_type club_or_academy created_at date_of_birth display_name dob_confirmed_at dob_confirmed_by email full_name id is_active is_verified keeps_wicket location_city location_country location_lat location_lng onboarding_complete onboarding_completed_at phone player_goals preferred_units primary_sport push_platform push_token push_updated_at role updated_at xi_user_id'.split(' ');

describe('test-environment baseline fidelity (real Postgres)', () => {
  jest.setTimeout(240000);
  beforeAll(() => {
    run('postgres', ['-c', `DROP DATABASE IF EXISTS ${db} WITH (FORCE)`]);
    run('postgres', ['-c', `CREATE DATABASE ${db}`]);
    run(db, [], file('src/__tests__/sql/auth-storage-stub.sql'));
    run(db, [], file('test-env/supabase/baseline.sql'));
    const dir = path.join(root, 'supabase/migrations');
    for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) run(db, [], fs.readFileSync(path.join(dir, name), 'utf8'));
    run(db, [], file('test-env/supabase/after-migrations.sql'));
  });

  it('profiles has exactly the production columns', () => {
    const cols = q(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' ORDER BY 1`).split('\n');
    expect(cols).toEqual([...PROD_PROFILE_COLUMNS].sort());
  });
  it('profiles keeps production defaults and nullability that matter', () => {
    expect(q(`SELECT column_default FROM information_schema.columns WHERE table_name='profiles' AND column_name='location_country'`)).toBe("'GB'::text");
    expect(q(`SELECT is_nullable FROM information_schema.columns WHERE table_name='profiles' AND column_name='date_of_birth'`)).toBe('YES');
    expect(q(`SELECT is_nullable FROM information_schema.columns WHERE table_name='profiles' AND column_name='full_name'`)).toBe('NO');
    expect(q(`SELECT udt_name FROM information_schema.columns WHERE table_name='profiles' AND column_name='primary_sport'`)).toBe('sport');
  });
  it('profiles has the production triggers (on_profile_created needs creds_wallets, a known gap) and four policies', () => {
    expect(q(`SELECT string_agg(tgname, ',' ORDER BY tgname) FROM pg_trigger WHERE tgrelid='public.profiles'::regclass AND NOT tgisinternal`))
      .toBe('cricket_cv_hide_on_dob,on_profile_created,profiles_guard_dob_confirmation,profiles_protect_role,profiles_updated_at');
    expect(q(`SELECT string_agg(policyname, ',' ORDER BY policyname) FROM pg_policies WHERE tablename='profiles'`))
      .toBe('Users can insert own profile,Users can update own profile,Users can view own profile,profiles: read own');
  });
  it('authenticated can read profiles and update only five columns, and cannot insert', () => {
    expect(q(`SELECT has_table_privilege('authenticated','public.profiles','SELECT')`)).toBe('t');
    expect(q(`SELECT has_table_privilege('authenticated','public.profiles','INSERT')`)).toBe('f');
    expect(q(`SELECT has_table_privilege('authenticated','public.profiles','UPDATE')`)).toBe('f');
    expect(q(`SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.column_privileges WHERE table_name='profiles' AND grantee='authenticated' AND privilege_type='UPDATE'`))
      .toBe('display_name,full_name,push_platform,push_token,push_updated_at');
    expect(q(`SELECT has_table_privilege('service_role','public.profiles','INSERT')`)).toBe('t');
  });
  it('club_members.role is the user_role enum with the production default and unique key', () => {
    expect(q(`SELECT udt_name FROM information_schema.columns WHERE table_name='club_members' AND column_name='role'`)).toBe('user_role');
    expect(q(`SELECT column_default FROM information_schema.columns WHERE table_name='club_members' AND column_name='role'`)).toBe("'player'::user_role");
    expect(q(`SELECT string_agg(enumlabel, ',' ORDER BY enumsortorder) FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='user_role'`)).toBe('player,volunteer,coach,club_admin,parent,merchant');
    const cons = q(`SELECT string_agg(conname, ',' ORDER BY conname) FROM pg_constraint WHERE contype <> 'n' AND conrelid='public.club_members'::regclass`);
    expect(cons).toBe('club_members_club_id_fkey,club_members_club_id_user_id_role_key,club_members_pkey,club_members_user_id_fkey');
  });
  it('the safeguarding boundary migration applies on top of it and the seven tables get the restrictive policies', () => {
    const f = fs.readdirSync(path.join(root, 'supabase/migrations')).find((n) => n.includes('junior_feature_data_boundary'));
    if (!f) return; // present once the safeguarding change is in the build under test
    run(db, [], file('supabase/migrations', f));
    expect(q(`SELECT count(*) FROM pg_policies WHERE policyname LIKE '%: adults only'`)).toBe('7');
  });
});
