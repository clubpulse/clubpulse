// Run after `next build`. Fails if browser source maps were produced, or the client bundles look unminified.
//
//   npm run build && npm run check:build-output
//
// Source maps in .next/static would publish the readable source of every client bundle. Server output (.next/server) is not served.

import fs from 'fs';
import path from 'path';

const walk = (d: string, out: string[] = []): string[] => {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};

export type BuildCheck = { ok: boolean; problems: string[]; checked: number };

export function checkBuildOutput(nextDir: string): BuildCheck {
  const staticDir = path.join(nextDir, 'static');
  const files = walk(staticDir);
  const problems: string[] = [];
  if (!fs.existsSync(staticDir) || files.length === 0) return { ok: false, problems: [`No build output at ${staticDir}. Run next build first.`], checked: 0 };
  for (const f of files.filter((x) => x.endsWith('.map'))) problems.push(`Browser source map in the build: ${path.relative(nextDir, f)}`);
  let checked = 0;
  for (const f of files.filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(f, 'utf8');
    if (s.length < 20_000) continue;
    checked++;
    if (/\/\/# sourceMappingURL=/.test(s)) problems.push(`Source map reference in ${path.relative(nextDir, f)}`);
    // Minified code keeps most of its source on a few very long lines. (Some pages embed a readable <style> block, so a low
    // average line length alone is not enough: look at the longest line.) Readable code never has a line this long.
    const longest = s.split('\n').reduce((m, l) => Math.max(m, l.length), 0);
    if (longest < 2000) problems.push(`Looks unminified: ${path.relative(nextDir, f)} (longest line ${longest} characters)`);
  }
  return { ok: problems.length === 0, problems, checked };
}

if (require.main === module) {
  const r = checkBuildOutput(path.join(process.cwd(), '.next'));
  if (r.ok) console.log(`Build output ok: no browser source maps, ${r.checked} large client bundles look minified.`);
  else { console.error(r.problems.join('\n')); process.exit(1); }
}
