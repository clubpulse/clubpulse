// Walks every row on Wellness, Academy and Home, on the web and in the phone app, and checks the screen it lands on.
// The bug this guards against: a path missing from the app's allowlist fell through to the first entry (Analyse).
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { safeAppPath } from '@/lib/auth/app-view';
import { tabsFor, type HubRole } from '@/lib/nav/hubs';
import { SECTIONS } from '@/lib/wellness/v1';
import { SECTIONS as APP_SECTIONS, SUPPORT_CARD } from '../../expo/lib/wellnessSections';
import { cardTarget } from '../../expo/lib/homeCards';
import { HOME_CARD_TITLES } from '@/lib/home/cards';
import { NAV_GROUPS } from '@/lib/nav/menu';
import wellness from '@/content/v1/wellness.json';

const root = process.cwd();
const PAGES = join(root, 'src/app');

/** Every route the website serves, as a list of patterns ([id] matches anything). Route groups in brackets are dropped. */
function routes(dir = PAGES, base = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      const seg = /^\(.*\)$/.test(name) ? '' : `/${name}`;
      out.push(...routes(full, base + seg));
    } else if (name === 'page.tsx') out.push(base || '/');
  }
  return out;
}
const ROUTES = routes();
const served = (path: string) => ROUTES.some((r) => new RegExp(`^${r.replace(/\[[^\]]+\]/g, '[^/]+')}$`).test(path));
const pathOf = (href: string) => href.split(/[?#]/)[0];

const rowsFor = (role: HubRole, tab: string) => tabsFor(role).filter((t) => t.key === tab).flatMap((t) => (t.segments.length ? t.segments.map((s) => ({ label: s.label, web: s.web })) : [{ label: t.label, web: t.web }]));

describe('Wellness: exactly six sections, each with its own screen', () => {
  const rows = rowsFor('player', 'wellness');
  it('the list is the six sections in order and nothing else', () => {
    expect(rows.map((r) => r.label)).toEqual(['Overview', 'Mental Skills', 'My Routine', 'Recovery and workload', 'Fitness', 'Support']);
    expect(SECTIONS.map((s) => s.title)).toEqual(rows.map((r) => r.label));
    expect(APP_SECTIONS.map((s) => s.title)).toEqual(rows.map((r) => r.label));
    expect(JSON.stringify(rows)).not.toMatch(/more|sharing/i);
  });
  it('every row has a website page of its own and the app keeps its path (never Analyse)', () => {
    for (const r of rows) {
      expect(served(pathOf(r.web)) ? pathOf(r.web) : `missing ${r.web}`).toBe(pathOf(r.web));
      expect(safeAppPath(r.web)).toBe(r.web);
      expect(safeAppPath(r.web)).not.toBe('/analyse');
    }
    expect(new Set(rows.map((r) => r.web)).size).toBe(6);
  });
  it('every row has its own native screen inside the Wellness tab, so the footer stays and Back returns to the list', () => {
    const dir = join(root, 'expo/app/(tabs)/wellness');
    expect(existsSync(join(dir, '_layout.tsx'))).toBe(true);
    expect(existsSync(join(dir, 'index.tsx'))).toBe(true);
    for (const s of APP_SECTIONS) {
      expect(s.route).toBe(`/(tabs)/wellness/${s.key}`);
      const file = join(dir, `${s.key}.tsx`);
      expect(existsSync(file)).toBe(true);
      const src = readFileSync(file, 'utf8');
      const web = rows.find((r) => r.label === s.title)!.web;
      expect(src).toContain(`path="${web}"`);
    }
  });
  it('the phone mirror matches the content', () => {
    expect(APP_SECTIONS.map((s) => s.note)).toEqual(wellness.home.map((h) => h.note));
    expect(SUPPORT_CARD).toEqual({ title: wellness.overview.cream.title, body: wellness.overview.cream.body, button: wellness.overview.cream.button });
  });
  it('the menu lists the same six for a player and none of the removed pages', () => {
    const group = NAV_GROUPS.find((g) => g.key === 'wellness')!;
    expect(group.links.map((l) => l.href)).toEqual(rows.map((r) => r.web));
    const all = JSON.stringify(NAV_GROUPS);
    for (const gone of ['/wellness/settings', '/wellness/team', '/wellbeing', 'Sharing']) expect(all).not.toContain(gone);
  });
  it('the phone Wellness tab has no More block and no Sharing screen', () => {
    expect(existsSync(join(root, 'expo/app/warmup/sharing.tsx'))).toBe(false);
    expect(existsSync(join(root, 'src/app/api/wellness/share'))).toBe(false);
    expect(existsSync(join(root, 'src/app/(dashboard)/wellness/settings'))).toBe(false);
    const idx = readFileSync(join(root, 'expo/app/(tabs)/wellness/index.tsx'), 'utf8');
    expect(idx).not.toMatch(/More|Sharing/);
  });
});

describe('Academy and Home rows land on a real screen', () => {
  for (const role of ['player', 'coach', 'parent'] as HubRole[]) {
    for (const tab of ['academy', 'home']) {
      const rows = rowsFor(role, tab);
      if (rows.length === 0) continue;
      it(`${role} ${tab}: every row is served by a website page`, () => {
        for (const r of rows) expect({ row: r.label, ok: served(pathOf(r.web)) }).toEqual({ row: r.label, ok: true });
      });
    }
  }
  it('every Academy row opens its own page in the app web view (none falls through to Analyse)', () => {
    for (const r of rowsFor('player', 'academy')) {
      expect(safeAppPath(r.web)).toBe(r.web);
    }
  });
  it('every Home card has a destination the phone knows, or no button at all', () => {
    expect(Object.keys(HOME_CARD_TITLES)).toEqual(['player', 'coach', 'parent', 'admin']);
    for (const href of ['/wellness', '/analyse', '/academy/plan', '/play', '/launch-scores', '/profile', '/coaching-history', '/coaching?tab=coach', '/parent', '/parent/concern', '/admin/club/members', '/admin/club/safeguarding']) {
      const t = cardTarget(href);
      expect({ href, ok: t !== null }).toEqual({ href, ok: true });
    }
    expect(cardTarget('/wellness')).toEqual({ screen: '/(tabs)/wellness/overview' });
  });
  it('every app screen a Home card points to exists', () => {
    const screens = ['/academy-plan', '/rewards', '/launch-scores', '/(tabs)/marketplace', '/(tabs)/profile', '/my-progress', '/safeguarding', '/(tabs)/club', '/analyse', '/(tabs)/wellness/overview'];
    for (const s of screens) {
      const base = join(root, 'expo/app', s);
      expect({ s, ok: existsSync(`${base}.tsx`) || existsSync(join(base, 'index.tsx')) }).toEqual({ s, ok: true });
    }
  });
  it('a path outside the allowlist still falls back, and a lookalike prefix does not slip through', () => {
    expect(safeAppPath('/somewhere-else')).toBe('/analyse');
    expect(safeAppPath('/wellnessx')).toBe('/analyse');
    expect(safeAppPath('//evil.example')).toBe('/analyse');
    expect(safeAppPath('/wellness/skills/3')).toBe('/wellness/skills/3');
    expect(safeAppPath('/academy/lesson/foundation.1?x=1')).toBe('/academy/lesson/foundation.1?x=1');
  });
});

describe('retired Wellness pages redirect to their nearest section', () => {
  const cfg = readFileSync(join(root, 'next.config.ts'), 'utf8');
  const cases: [string, string][] = [['/wellbeing', '/wellness'], ['/match-mood', '/wellness'], ['/injury-intel', '/wellness/recovery']];
  for (const [from, to] of cases) {
    it(`${from} goes to ${to} on the web and in the phone web view`, () => {
      expect(cfg).toMatch(new RegExp(`source: "${from}", destination: "${to}"`));
      expect(safeAppPath(from)).toBe(to);
      expect(existsSync(join(root, 'src/app/(dashboard)', from.slice(1), 'page.tsx'))).toBe(false);
      expect(existsSync(join(root, 'src/app/(dashboard)', to.slice(1), 'page.tsx'))).toBe(true);
    });
  }
});

describe('Academy on the phone stays inside its tab', () => {
  it('has its own stack, a web screen in it, and the hub opens Academy pages there', () => {
    for (const f of ['_layout.tsx', 'index.tsx', 'web.tsx']) expect(existsSync(join(root, 'expo/app/(tabs)/learn', f))).toBe(true);
    expect(existsSync(join(root, 'expo/app/(tabs)/learn.tsx'))).toBe(false);
    const hub = readFileSync(join(root, 'expo/components/v6/HubLanding.tsx'), 'utf8');
    expect(hub).toContain("'/(tabs)/learn/web'");
    expect(hub).toContain("web('/academy', 'Academy')");
  });
});
