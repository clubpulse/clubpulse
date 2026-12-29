// Removes the synthetic scenario data and the synthetic accounts. Same guard as seeding.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { assertTestEnvironment } from './guard.cjs';
import { loadTestEnv } from './load-env.mjs';

const env = loadTestEnv();
assertTestEnvironment(env);
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, TEST_DATABASE_URL: dbUrl } = env;
if (!key || !dbUrl) { console.error('SUPABASE_SERVICE_ROLE_KEY and TEST_DATABASE_URL are required.'); process.exit(1); }
const sql = spawnSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-q', '-f', path.join(process.cwd(), 'test-env/seed/reset.sql')], { stdio: 'inherit' });
if (sql.status !== 0) process.exit(1);
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const list = await (await fetch(`${url}/auth/v1/admin/users?per_page=200`, { headers })).json();
for (const u of list.users ?? []) if (u.email?.endsWith('@example.test')) await fetch(`${url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers });
console.log('Synthetic data and accounts removed. For a full wipe: supabase db reset (local only).');
