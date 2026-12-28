// Migration compatibility checks that need no database. The real-Postgres suites apply them for real.
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTION_PROJECT_REF } from './guard.cjs';

const dir = path.join(process.cwd(), 'supabase/migrations');
const files = fs.readdirSync(dir).filter((n) => n.endsWith('.sql')).sort();
const problems = [];
const versions = new Set();
const extensions = new Set();
for (const name of files) {
  const m = name.match(/^(\d{14})_[a-z0-9_]+\.sql$/);
  if (!m) { problems.push(`${name}: file name is not <14-digit version>_<name>.sql`); continue; }
  if (versions.has(m[1])) problems.push(`${name}: duplicate version ${m[1]}`);
  versions.add(m[1]);
  const sql = fs.readFileSync(path.join(dir, name), 'utf8');
  const code = sql.replace(/--.*$/gm, '');
  // A mention in a comment is only a note. A mention in code would point a statement at production.
  if (code.includes(PRODUCTION_PROJECT_REF)) problems.push(`${name}: code refers to the production project`);
  if (/^\\\w/m.test(sql)) problems.push(`${name}: contains a psql meta-command, which the Supabase CLI will not run`);
  for (const e of sql.matchAll(/CREATE\s+EXTENSION\s+(?:IF\s+NOT\s+EXISTS\s+)?"?([a-z_0-9-]+)"?/gi)) extensions.add(e[1]);
}
console.log(`${files.length} migrations, ${extensions.size} extensions used: ${[...extensions].join(', ') || 'none'}`);
console.log('Objects the migrations assume exist but do not create: public.profiles (see test-env/supabase/baseline.sql), auth and storage (provided by Supabase).');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Migration file checks passed.');
