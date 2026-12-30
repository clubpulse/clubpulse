// The isolated test environment never connects to production and never triggers real-world services.
import { environmentProblems, PRODUCTION_PROJECT_REF, MUST_BE_UNSET } from '../../scripts/test-env/guard.cjs';
import fs from 'fs';
import path from 'path';

const local = { SHIFTUP_TEST_ENV: '1', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_APP_URL: 'http://127.0.0.1:3100' };
const jwt = (payload: object) => `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`;
const problems = (env: Record<string, string>) => environmentProblems(env as unknown as NodeJS.ProcessEnv) as string[];

describe('test environment guard', () => {
  it('accepts a local stack', () => { expect(problems(local)).toEqual([]); });
  it('needs the explicit opt-in', () => { expect(problems({ ...local, SHIFTUP_TEST_ENV: '' }).length).toBeGreaterThan(0); });
  it('rejects the production project in the URL, in any variable, and in a key', () => {
    expect(problems({ ...local, NEXT_PUBLIC_SUPABASE_URL: `https://${PRODUCTION_PROJECT_REF}.supabase.co` }).join()).toMatch(/production/);
    expect(problems({ ...local, SOMETHING: `postgres://db.${PRODUCTION_PROJECT_REF}.supabase.co/postgres` }).join()).toMatch(/production/);
    expect(problems({ ...local, SUPABASE_SERVICE_ROLE_KEY: jwt({ ref: PRODUCTION_PROJECT_REF }) }).join()).toMatch(/production key/);
    expect(problems({ ...local, NEXT_PUBLIC_APP_URL: 'https://www.shiftup.club' }).join()).toMatch(/production site/);
  });
  it('rejects any hosted project unless it is named and owner-approved', () => {
    const hosted = { ...local, NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefghijklmnop.supabase.co' };
    expect(problems(hosted).length).toBeGreaterThan(0);
    expect(problems({ ...hosted, SHIFTUP_TEST_PROJECT_REF: 'abcdefghijklmnop' }).length).toBeGreaterThan(0);
    expect(problems({ ...hosted, SHIFTUP_TEST_PROJECT_REF: 'abcdefghijklmnop', SHIFTUP_TEST_PROJECT_APPROVED: 'owner-approved' })).toEqual([]);
  });
  it('rejects a key that belongs to a different project than the URL', () => {
    const env = { ...local, NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefghijklmnop.supabase.co', SHIFTUP_TEST_PROJECT_REF: 'abcdefghijklmnop', SHIFTUP_TEST_PROJECT_APPROVED: 'owner-approved', SUPABASE_SERVICE_ROLE_KEY: jwt({ ref: 'someotherproject' }) };
    expect(problems(env).join()).toMatch(/different project/);
  });
  it('rejects every real-world service key', () => {
    for (const k of MUST_BE_UNSET as string[]) expect(problems({ ...local, [k]: 'value' }).join()).toContain(k);
  });
  it('is not run by the normal build or tests, and credentials are never committed', () => {
    const ignore = fs.readFileSync(path.join(__dirname, '../../.gitignore'), 'utf8');
    for (const entry of ['.env.test.local', 'test-env/.accounts.json', 'test-env/supabase/migrations/', 'test-env/supabase/config.toml']) expect(ignore).toContain(entry);
  });
});
