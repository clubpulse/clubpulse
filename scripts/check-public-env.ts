// Only the Supabase URL and its anon/publishable key may be public, plus plain on/off flags and URLs.
// Anything starting NEXT_PUBLIC_ (web) or EXPO_PUBLIC_ (mobile) is readable by every visitor, so a secret must never use that prefix.
//
//   npm run check:public-env

import fs from 'fs';
import path from 'path';

const SECRETISH = /SECRET|SERVICE|PRIVATE|PASSWORD|PASSWD|TOKEN|WEBHOOK|SIGNING|JWT|CREDENTIAL|BEARER/i;
const KEYISH = /KEY/i;
// Site keys are public by design (Supabase anon/publishable key, Cloudflare Turnstile site key).
const ALLOWED_KEYS = /^((NEXT|EXPO)_PUBLIC_(SUPABASE_)?(ANON|PUBLISHABLE)_KEY|(NEXT|EXPO)_PUBLIC_TURNSTILE_SITE_KEY)$/;
const NAME = /\b((?:NEXT|EXPO)_PUBLIC_[A-Z0-9_]+)\b/g;

export function publicNames(text: string): string[] {
  return [...new Set([...text.matchAll(NAME)].map((m) => m[1]))];
}

export function badPublicNames(names: string[]): string[] {
  return names.filter((n) => SECRETISH.test(n) || (KEYISH.test(n) && !ALLOWED_KEYS.test(n)));
}

const SKIP = new Set(['node_modules', '.next', '.git', 'dist', '.expo']);
const walk = (d: string, out: string[] = []): string[] => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|jsx|mjs|json|md|example|yml|yaml)$/.test(e.name) || e.name.startsWith('.env')) out.push(p);
  }
  return out;
};

export function scanRepo(root: string): { names: string[]; bad: Array<{ name: string; file: string }> } {
  const found = new Map<string, string>();
  for (const f of walk(root)) {
    if (f.endsWith('package-lock.json') || f.includes(`${path.sep}__tests__${path.sep}`) || f.endsWith('check-public-env.ts')) continue;
    for (const n of publicNames(fs.readFileSync(f, 'utf8'))) if (!found.has(n)) found.set(n, path.relative(root, f));
  }
  const names = [...found.keys()].sort();
  return { names, bad: badPublicNames(names).map((name) => ({ name, file: found.get(name)! })) };
}

if (require.main === module) {
  const r = scanRepo(process.cwd());
  console.log(`Public env names in use (${r.names.length}): ${r.names.join(', ')}`);
  if (r.bad.length) { console.error(`\nNot allowed as public:\n${r.bad.map((b) => `  ${b.name}  (${b.file})`).join('\n')}`); process.exit(1); }
  console.log('Only the Supabase URL and anon key, plain flags and URLs are public.');
}
