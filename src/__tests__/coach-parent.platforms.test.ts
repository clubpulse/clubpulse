import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { tabsFor, landingPath, type HubRole } from '@/lib/nav/hubs';
import { safeAppPath } from '@/lib/auth/app-view';
import { parentCards, coachCards } from '@/lib/home/cards';

const root = join(__dirname, '..', '..');
const hasPage = (webPath: string) => {
  const p = webPath.split('?')[0].replace(/^\//, '');
  return [join(root, 'src/app/(dashboard)', p, 'page.tsx'), join(root, 'src/app', p, 'page.tsx')].some(existsSync);
};

describe('every coach and parent tab and segment opens a real page', () => {
  for (const role of ['coach', 'parent'] as HubRole[]) {
    const paths = tabsFor(role).flatMap((t) => [t.web, ...t.segments.map((s) => s.web)]);
    it(`${role}: each path has a page and passes safeAppPath`, () => {
      for (const web of paths) {
        expect({ web, page: hasPage(web) }).toEqual({ web, page: true });
        expect(safeAppPath(web)).toBe(web);
      }
    });
  }
  it('Discover is not the people path, which has no index page', () => {
    const discover = tabsFor('coach').find((t) => t.key === 'community')!.segments.find((s) => s.key === 'discover')!;
    expect(discover.web).not.toBe('/community/people');
    expect(hasPage(discover.web)).toBe(true);
  });
  it('the coach profile, concern form and rating pages are allowed in the app view', () => {
    for (const p of ['/coach', '/coach/payouts', '/parent/concern', '/coaching/rate/5a1f3c1e-0000-4000-8000-000000000001']) expect(safeAppPath(p)).toBe(p);
    expect(hasPage('/parent/concern')).toBe(true);
    expect(existsSync(join(root, 'src/app/(dashboard)/coaching/rate/[id]/page.tsx'))).toBe(true);
  });
});

describe('where people land after signing in', () => {
  it('a coach opens Students, a parent opens My Juniors, the others keep Home', () => {
    expect(landingPath('coach')).toBe('/form-guide');
    expect(landingPath('parent')).toBe('/parent/juniors');
    expect(landingPath('player')).toBe('/dashboard');
    expect(landingPath('admin')).toBe('/dashboard');
  });
});

describe('phone parent tabs', () => {
  const read = (f: string) => readFileSync(join(root, 'expo/app/(tabs)', f), 'utf8');
  it('Progress and Messages show the page directly, with no link menu', () => {
    for (const f of ['progress.tsx', 'messages.tsx']) {
      expect(read(f)).not.toContain('HubLanding');
      expect(read(f)).toContain('HubScreen');
    }
  });
  it('the home cards open the real parent screens', () => {
    const map = readFileSync(join(root, 'expo/lib/homeCards.ts'), 'utf8');
    expect(map).toContain("'/parent/concern': { screen: '/report-concern' }");
    expect(map).not.toContain("'/parent': { screen: '/safeguarding' }");
  });
});

describe('parent home cards', () => {
  const kid = { id: 'a', name: 'Sam T.' };
  it('never mention wellness or check-ins, and point at real pages', () => {
    const cs = parentCards({ children: [kid], selected: { ...kid, weekly: 5, drills: 2, locked: false, consentWithdrawn: false } });
    const text = JSON.stringify(cs).toLowerCase();
    expect(text).not.toMatch(/wellness|check-in|wellbeing/);
    for (const c of cs) { expect(hasPage(c.href)).toBe(true); expect(c.href).not.toContain('?child='); }
    expect(parentCards({ children: [], selected: null })[0].href).toBe('/parent/juniors/new');
  });
  it('the child list and the child record only use links the club has verified', () => {
    for (const f of ['src/lib/home/cards.ts', 'src/lib/mobile/club-data.ts']) {
      const src = readFileSync(join(root, f), 'utf8');
      const fn = src.slice(src.indexOf(f.endsWith('cards.ts') ? 'async function loadParent' : 'export async function getJuniorForParent'));
      expect(fn.slice(0, 1800)).toContain("not('verified_at', 'is', null)");
    }
    const all = readFileSync(join(root, 'src/lib/home/cards.ts'), 'utf8');
    expect(all.slice(all.indexOf('async function loadParent'), all.indexOf('async function loadAdmin'))).not.toContain('wellness_readiness');
  });
  it('coach cards say where to look instead of a count nobody keeps', () => {
    const cs = coachCards({ nextSession: null, awaitingClips: 2 });
    expect(cs[1]).toMatchObject({ headline: '2', empty: false });
    expect(cs[2].href).toBe('/community/notifications');
  });
});
