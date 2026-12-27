/** @jest-environment node */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['src', 'expo'];
const SKIP = new Set(['node_modules', '.next']);
const RATE = /500 Scores = £1|500 Scores equal £1|500 Scores is £1|500 = 1 pound|SCORES_PER_POUND = 500/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|json|md)$/.test(name) && !p.includes('/__tests__/')) out.push(p);
  }
  return out;
}

describe('Scores rate copy', () => {
  it('states 100 Scores = £1 everywhere the old 500 rate was shown', () => {
    const hits: string[] = [];
    for (const root of ROOTS) {
      for (const file of walk(root)) {
        const text = readFileSync(file, 'utf8');
        if (RATE.test(text)) hits.push(file);
      }
    }
    expect(hits).toEqual([]);
  });
});
