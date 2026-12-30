import fs from 'node:fs';
import path from 'node:path';

/** .env.test.local (never committed) over the process environment. Only the test file is read: never .env.local or .env.production. */
export function loadTestEnv(root = process.cwd()) {
  const env = { ...process.env };
  const file = path.join(root, '.env.test.local');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}
