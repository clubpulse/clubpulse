import fs from 'node:fs';
import path from 'node:path';

// The research clip and meshes live in a private bucket. None of them, and nothing that names the source video, may enter the repo.
const ROOT = process.cwd();
const SKIP = new Set(['node_modules', '.next', '.git', '.vercel', 'coverage']);
const BANNED_FILE = /\.(mp4|mov|npz|glb)$|\.i16\.bin$|\.u16\.bin$/i;
const ALLOWED_DIRS = [path.join('src', 'components', 'research-lab'), path.join('src', 'lib', 'research-lab')];
const ALLOWED_FILES = new Set([path.join('src', '__tests__', 'research-lab.no-assets.test.ts')]);
const TEXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdx|css|html|sql|yml|yaml|txt)$/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(ROOT).map((f) => path.relative(ROOT, f));

describe('research lab keeps private files out of the repo', () => {
  it('has no media or mesh files', () => {
    expect(files.filter((f) => BANNED_FILE.test(f))).toEqual([]);
  });
  it('mentions the source video only inside the research lab folders', () => {
    const needle = ['UNcqaPYx', 'JDA'].join('');
    const offenders = files.filter((f) => {
      if (ALLOWED_FILES.has(f) || ALLOWED_DIRS.some((d) => f.startsWith(d + path.sep)) || !TEXT.test(f)) return false;
      try { return fs.readFileSync(path.join(ROOT, f), 'utf8').includes(needle); } catch { return false; }
    });
    expect(offenders).toEqual([]);
  });
});
