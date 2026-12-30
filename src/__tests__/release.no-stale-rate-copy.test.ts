/** @jest-environment node */
// Release guard: the approved standard is 100 Scores = £1 (so 500 Scores = £5). No customer-facing copy may say 500 Scores = £1.
import fs from 'fs';
import path from 'path';

const ROOTS = ['src', 'expo'];
const SKIP = new Set(['node_modules', '__tests__', '.next', 'ios', 'android']);
const STALE = [/500 Scores = £1\b/, /\(500 = £1\)/, /\(500 = 1 pound\)/, /500 Scores a pound/i];

function walk(dir: string, out: string[]) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|json)$/.test(e.name)) out.push(p);
  }
}

describe('release: no stale 500 Scores = £1 copy', () => {
  it('finds none in source', () => {
    const files: string[] = [];
    ROOTS.forEach((r) => walk(path.join(process.cwd(), r), files));
    const hits = files.filter((f) => { const s = fs.readFileSync(f, 'utf8'); return STALE.some((re) => re.test(s)); });
    expect(hits).toEqual([]);
  });
});
