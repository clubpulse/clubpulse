// Which files end up in the browser bundle? Starts from every file that begins with 'use client' and follows imports,
// stopping at 'use server' files (Next replaces those with a network call, so their code stays on the server).
// A rough but useful picture: it ignores dynamic conditions and tree-shaking, so it over-reports a little.
//
//   npm run audit:client        prints what scoring, model and content code the browser can see

import fs from 'fs';
import path from 'path';

export type ClientGraph = { roots: string[]; reachable: string[]; why: Map<string, string>; /** 'use server' files a client file imports. Next ships a network call for these, not their code. */ actions: string[] };

const walk = (d: string, out: string[] = []): string[] => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !p.includes('__tests__')) out.push(p);
  }
  return out;
};

const directive = (s: string, name: string) => new RegExp(`^\\s*(//.*\\n|/\\*[\\s\\S]*?\\*/\\s*)*['"]${name}['"]`).test(s);

export function buildClientGraph(srcRoot: string): ClientGraph {
  const files = walk(srcRoot);
  const src = new Map(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));
  const resolve = (from: string, spec: string): string | null => {
    const base = spec.startsWith('@/') ? path.join(srcRoot, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null;
    if (!base) return null;
    for (const e of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if (src.has(base + e)) return base + e;
    return null;
  };
  const imports = (f: string): string[] => {
    const s = src.get(f)!;
    if (directive(s, 'use server')) return [];
    const out: string[] = [];
    // `import type` and `export type` are erased at build time, so they do not count.
    const re = /(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
    for (const m of s.matchAll(re)) {
      const r = resolve(f, m[1] ?? m[2] ?? m[3]);
      if (r) out.push(r);
    }
    return out;
  };
  const roots = files.filter((f) => directive(src.get(f)!, 'use client'));
  const why = new Map<string, string>(roots.map((r) => [r, r]));
  const queue = roots.map((r) => r);
  const actions = new Set<string>();
  while (queue.length) {
    const f = queue.shift()!;
    for (const i of imports(f)) {
      if (directive(src.get(i)!, 'use server')) { actions.add(i); continue; }
      if (!why.has(i)) { why.set(i, why.get(f)!); queue.push(i); }
    }
  }
  const rel = (f: string) => path.relative(srcRoot, f);
  return { roots: roots.map(rel), reachable: [...why.keys()].map(rel).sort(), why: new Map([...why].map(([k, v]) => [rel(k), rel(v)])), actions: [...actions].map(rel).sort() };
}

/** Files the browser can reach that must never be there: they hold the admin key, server-only code or request headers. */
export function forbiddenInClient(srcRoot: string, g: ClientGraph): string[] {
  return g.reachable.filter((f) => /from\s+['"]server-only['"]|import\s+['"]server-only['"]|supabase\/admin|next\/headers|SUPABASE_SERVICE_ROLE/.test(fs.readFileSync(path.join(srcRoot, f), 'utf8')));
}

if (require.main === module) {
  const srcRoot = path.join(process.cwd(), 'src');
  const g = buildClientGraph(srcRoot);
  const looksSensitive = /scor|drill|model|pose|analy|academy|metric|rating|baseline|lbw|bowl|bat|coach|quiz/i;
  console.log(`${g.roots.length} client components reach ${g.reachable.length} files, and call ${g.actions.length} server action files (their code stays on the server).`);
  console.log('\nScoring, analysis, model and content code the browser can see (file <- first client component that reaches it):');
  for (const f of g.reachable.filter((x) => x.startsWith('lib/') && looksSensitive.test(x))) console.log(`  ${f}  <-  ${g.why.get(f)}`);
  const bad = forbiddenInClient(srcRoot, g);
  console.log(bad.length ? `\nFORBIDDEN in the client graph:\n  ${bad.join('\n  ')}` : '\nNothing server-only or holding the admin key is reachable from the browser.');
  process.exit(bad.length ? 1 : 0);
}
