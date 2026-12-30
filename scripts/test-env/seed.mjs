// Creates the synthetic accounts through the sign-up service, then applies test-env/seed/scenarios.sql.
//   node scripts/test-env/seed.mjs
// Needs .env.test.local with NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and TEST_DATABASE_URL (all local, or an owner-approved test project).
// Passwords are generated here, written only to test-env/.accounts.json (git-ignored, mode 600) and never printed.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { assertTestEnvironment } from './guard.cjs';
import { loadTestEnv } from './load-env.mjs';

const env = loadTestEnv();
assertTestEnvironment(env);
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, TEST_DATABASE_URL: dbUrl } = env;
if (!key || !dbUrl) { console.error('SUPABASE_SERVICE_ROLE_KEY and TEST_DATABASE_URL are required (local values from `supabase status`).'); process.exit(1); }

const PEOPLE = ['adult.new', 'adult.established', 'adult.paid-off', 'adult.independent', 'junior.consented', 'junior.young', 'junior.pending', 'junior.unknown-age', 'coach', 'parent', 'club.admin'];
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
const accountsFile = path.join(process.cwd(), 'test-env/.accounts.json');
const accounts = fs.existsSync(accountsFile) ? JSON.parse(fs.readFileSync(accountsFile, 'utf8')) : {};

for (const name of PEOPLE) {
  const email = `${name}@example.test`;
  const password = accounts[name]?.password ?? crypto.randomBytes(18).toString('base64url');
  // The ordinary admin sign-up call: the account goes through the same auth service as any other.
  let res = await fetch(`${url}/auth/v1/admin/users`, { method: 'POST', headers, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { synthetic: true } }) });
  if (res.status === 422) {
    // Already exists: look it up and set the stored password again
    const list = await (await fetch(`${url}/auth/v1/admin/users?per_page=200`, { headers })).json();
    const found = (list.users ?? []).find((u) => u.email === email);
    if (!found) { console.error(`${email}: exists but could not be found`); process.exit(1); }
    res = await fetch(`${url}/auth/v1/admin/users/${found.id}`, { method: 'PUT', headers, body: JSON.stringify({ password }) });
  }
  if (!res.ok) { console.error(`${email}: sign-up service answered ${res.status}`); process.exit(1); }
  accounts[name] = { email, password };
}
fs.mkdirSync(path.dirname(accountsFile), { recursive: true });
fs.writeFileSync(accountsFile, JSON.stringify(accounts, null, 2), { mode: 0o600 });

const sql = spawnSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-q', '-f', path.join(process.cwd(), 'test-env/seed/scenarios.sql')], { stdio: 'inherit' });
if (sql.status !== 0) { console.error('Scenario SQL failed (is psql installed, and have the migrations been applied?).'); process.exit(1); }
console.log(`Seeded ${PEOPLE.length} synthetic accounts. Credentials are in test-env/.accounts.json (not committed).`);
