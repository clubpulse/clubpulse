import fs from 'fs';
import os from 'os';
import path from 'path';
import { badPublicNames, publicNames, scanRepo } from '../../scripts/check-public-env';
import { checkBuildOutput } from '../../scripts/check-build-output';
import { buildClientGraph, forbiddenInClient } from '../../scripts/client-graph';

const root = path.join(__dirname, '../..');
const src = path.join(root, 'src');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

const sourceFiles = (d: string, out: string[] = []): string[] => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) sourceFiles(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !p.includes('__tests__')) out.push(p);
  }
  return out;
};

describe('service-role key', () => {
  // The only places in src/ that may read the variable. Everything else goes through createAdminClient().
  const ALLOWED = ['lib/supabase/admin.ts', 'lib/demo/guard.ts', 'app/api/ai/merchant-intelligence/route.ts'];

  it('is read only in the allowed server files', () => {
    const readers = sourceFiles(src).filter((f) => /SUPABASE_SERVICE_ROLE/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(src, f));
    expect(readers.sort()).toEqual([...ALLOWED].sort());
  });

  it('the allowed readers that run in the app are marked server-only', () => {
    expect(read('src/lib/supabase/admin.ts')).toMatch(/import ['"]server-only['"]/);
    expect(read('src/app/api/ai/merchant-intelligence/route.ts')).toMatch(/import ['"]server-only['"]/);
  });

  it('is never read by a client component', () => {
    for (const f of sourceFiles(src)) {
      const s = fs.readFileSync(f, 'utf8');
      if (/^\s*['"]use client['"]/.test(s)) expect(s).not.toMatch(/SUPABASE_SERVICE_ROLE|supabase\/admin/);
    }
  });

  it('is never read by the Expo app', () => {
    const exp = path.join(root, 'expo');
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of walk(exp).filter((x) => /\.(ts|tsx|js|json)$/.test(x))) expect(fs.readFileSync(f, 'utf8')).not.toMatch(/SERVICE_ROLE/);
  });
});

describe('public env names', () => {
  it('allows the Supabase URL and anon key, flags and URLs', () => {
    expect(badPublicNames(['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'EXPO_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_PUBLISHABLE_KEY', 'NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_RAFFLES_ENABLED', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'EXPO_PUBLIC_TURNSTILE_SITE_KEY'])).toEqual([]);
  });
  it('rejects anything that looks like a secret', () => {
    expect(badPublicNames(['NEXT_PUBLIC_SERVICE_ROLE_KEY', 'NEXT_PUBLIC_STRIPE_SECRET', 'EXPO_PUBLIC_API_KEY', 'NEXT_PUBLIC_ANTHROPIC_KEY', 'NEXT_PUBLIC_WEBHOOK_URL', 'NEXT_PUBLIC_ADMIN_TOKEN'])).toHaveLength(6);
  });
  it('finds names in text', () => {
    expect(publicNames('a NEXT_PUBLIC_X_ENABLED b EXPO_PUBLIC_Y c NEXT_PUBLIC_X_ENABLED')).toEqual(['NEXT_PUBLIC_X_ENABLED', 'EXPO_PUBLIC_Y']);
  });
  it('the repo uses only allowed public names', () => {
    const r = scanRepo(root);
    expect(r.names.length).toBeGreaterThan(5);
    expect(r.bad).toEqual([]);
  });
});

describe('browser source maps and minification', () => {
  it('next.config does not turn browser source maps on', () => {
    const cfg = read('next.config.ts');
    expect(cfg).not.toMatch(/productionBrowserSourceMaps:\s*true/);
    expect(cfg).toMatch(/productionBrowserSourceMaps:\s*false/);
    expect(cfg).not.toMatch(/swcMinify:\s*false|minify:\s*false|turbopackMinify:\s*false/);
  });

  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nextout-'));
  const put = (dir: string, rel: string, body: string) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
  const minified = 'a=function(){return 1};'.repeat(3000);

  it('passes a minified build with no maps', () => {
    const d = tmp(); put(d, 'static/chunks/app.js', minified);
    expect(checkBuildOutput(d)).toMatchObject({ ok: true, checked: 1 });
  });
  it('fails when a .map file is in static', () => {
    const d = tmp(); put(d, 'static/chunks/app.js', minified); put(d, 'static/chunks/app.js.map', '{}');
    const r = checkBuildOutput(d);
    expect(r.ok).toBe(false);
    expect(r.problems.join()).toMatch(/source map/i);
  });
  it('fails when a bundle points at a source map', () => {
    const d = tmp(); put(d, 'static/chunks/app.js', `${minified}\n//# sourceMappingURL=app.js.map`);
    expect(checkBuildOutput(d).ok).toBe(false);
  });
  it('fails an unminified bundle', () => {
    const d = tmp(); put(d, 'static/chunks/app.js', 'const value = computeSomething(argument);\n'.repeat(1200));
    expect(checkBuildOutput(d).problems.join()).toMatch(/unminified/);
  });
  it('fails when there is no build output', () => {
    expect(checkBuildOutput(tmp()).ok).toBe(false);
  });
});

describe('what the browser bundle can reach', () => {
  const g = buildClientGraph(src);
  it('reaches no server-only code, admin client or request headers', () => {
    expect(g.roots.length).toBeGreaterThan(50);
    expect(forbiddenInClient(src, g)).toEqual([]);
  });
  it('does not reach the Academy lesson content and its quiz answers', () => {
    expect(g.reachable).not.toContain('lib/academy/content.ts');
    expect(g.reachable).not.toContain('lib/academy/logic.ts');
  });
  it('does not reach any service-layer module that talks to the database as the service role', () => {
    expect(g.reachable.filter((f) => /^lib\/(supabase\/(admin|server)|auth\/(server|admin))/.test(f))).toEqual([]);
  });
});
