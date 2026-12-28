// Remaining under-18 access paths for Wellness and Coach AI: the club wellbeing check-in actions, the links that led a
// junior to the restricted screen (menu, tabs, Home check-in card, pillar card, development page), and unknown age.
type Person = { dob: string | null; clubRows: Array<{ is_junior: boolean | null; role?: string; is_active?: boolean }> };
let person: Person;
const reads: string[] = [];

function chain(result: unknown, table = '') {
  const c: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'in', 'not', 'limit', 'order', 'gte', 'lte', 'neq', 'is', 'upsert', 'delete', 'maybeSingle_']) c[m] = () => c;
  c.maybeSingle = async () => { reads.push(table); return { data: result && !Array.isArray(result) ? result : Array.isArray(result) ? result[0] ?? null : null, error: null }; };
  c.single = c.maybeSingle;
  c.then = (res: (v: unknown) => unknown) => { reads.push(table); return Promise.resolve({ data: result, error: null, count: 0 }).then(res); };
  return c;
}
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (t: string) => {
      if (t === 'club_members') return chain(person.clubRows, t);
      if (t === 'profiles') return chain(person.dob ? [{ date_of_birth: person.dob }] : [], t);
      return chain([], t);
    },
  }),
}));
jest.mock('@/lib/community/service', () => ({ parentsOf: async () => ['p1'], communityOpen: () => false }));
const userClient = jest.fn(async () => { throw new Error('feature data must not be read for an ineligible person'); });
jest.mock('@/lib/supabase/server', () => ({ createClient: () => userClient() }));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'u1', email: 'u1@example.test' }) }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));

import fs from 'fs';
import path from 'path';
import { submitCheckin, getMyCheckins, getThisWeeksCheckin } from '@/lib/actions/wellbeing';
import { getAudience } from '@/lib/nav/audience';
import { adultFeaturesBlocked, canSee, menuFor, NAV_GROUPS, type Audience } from '@/lib/nav/menu';
import { tabsFor, barFor } from '@/lib/nav/hubs';
import { getPillarFacts } from '@/lib/nav/pillar-facts';
import { getHomeCards } from '@/lib/home/cards';

const adult = (): Person => ({ dob: '1990-05-05', clubRows: [{ is_junior: false, role: 'member', is_active: true }] });
const consentedJunior = (): Person => ({ dob: '2012-03-03', clubRows: [{ is_junior: true, role: 'member', is_active: true }] });
// Under 18 by date of birth with NO club membership at all: the case the navigation's own junior test missed
const independentJunior = (): Person => ({ dob: '2012-03-03', clubRows: [] });
const unknownAge = (): Person => ({ dob: null, clubRows: [{ is_junior: false, role: 'member', is_active: true }] });
const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

beforeEach(() => { reads.length = 0; userClient.mockClear(); });

describe.each([['consented junior', consentedJunior], ['independent junior (no club)', independentJunior], ['unknown age', unknownAge]])('%s: club wellbeing check-in', (_n, make) => {
  beforeEach(() => { person = make(); });
  it('cannot submit, read, or look up this week\'s check-in', async () => {
    for (const r of [await submitCheckin('club1', 3, 3, 'note'), await getMyCheckins('club1'), await getThisWeeksCheckin('club1')]) {
      expect(r).toMatchObject({ success: false });
    }
    expect(userClient).not.toHaveBeenCalled();
  });
});

describe('adult: club wellbeing check-in', () => {
  it('still reaches the data layer', async () => {
    person = adult();
    await expect(getThisWeeksCheckin('club1')).rejects.toThrow('must not be read'); // the stub client throws only if it is reached
    expect(userClient).toHaveBeenCalled();
  });
});

describe('navigation shows Wellness and Coach AI only to eligible people', () => {
  const base: Audience = { roles: ['player'], junior: false, admin: false };
  const links = (a: Audience) => menuFor(a).flatMap((g) => g.links.map((l) => l.href));
  it('marks every Wellness link and Coach AI', () => {
    const wellness = NAV_GROUPS.find((g) => g.key === 'wellness')!.links;
    expect(wellness.every((l) => l.adultFeature)).toBe(true);
    expect(NAV_GROUPS.flatMap((g) => g.links).find((l) => l.href === '/companion')?.adultFeature).toBe(true);
  });
  it('hides them for an all-junior audience and for a blocked audience, shows them to an eligible adult', () => {
    for (const a of [{ ...base, junior: true }, { ...base, featuresBlocked: true }]) {
      const hrefs = links(a);
      expect(hrefs.some((h) => h.startsWith('/wellness'))).toBe(false);
      expect(hrefs).not.toContain('/companion');
    }
    expect(links(base)).toContain('/wellness');
    expect(links(base)).toContain('/companion');
    expect(canSee(NAV_GROUPS.flatMap((g) => g.links).find((l) => l.href === '/companion')!, { ...base, featuresBlocked: true })).toBe(false);
  });
  it('drops the Wellness tab from the bar for a blocked audience', () => {
    expect(tabsFor('player', { featuresBlocked: true }).some((t) => t.key === 'wellness')).toBe(false);
    expect(barFor('player', { featuresBlocked: true }).some((t) => t.href === '/wellness')).toBe(false);
    expect(tabsFor('player').some((t) => t.key === 'wellness')).toBe(true);
  });
});

describe('getAudience marks who is blocked, including independent juniors and unknown age', () => {
  it.each([['consented junior', consentedJunior, true], ['independent junior', independentJunior, true], ['unknown age', unknownAge, true], ['adult', adult, false]])('%s', async (_n, make, blocked) => {
    person = make();
    const a = await getAudience(`user-${Math.random()}`);
    expect(adultFeaturesBlocked(a)).toBe(blocked);
  });
});

describe('Home', () => {
  it.each([['consented junior', consentedJunior], ['independent junior', independentJunior], ['unknown age', unknownAge]])('%s is not offered the daily check-in card', async (_n, make) => {
    person = make();
    const cards = await getHomeCards('player', 'u1');
    expect(cards.some((c) => c.key === 'checkin')).toBe(false);
    expect(cards.some((c) => c.href === '/wellness')).toBe(false);
  });
  it('an adult still gets it', async () => {
    person = adult();
    expect((await getHomeCards('player', 'u1')).some((c) => c.key === 'checkin')).toBe(true);
  });
  it('the pillar fact does not read Wellness data when Wellness is closed to the person', async () => {
    person = consentedJunior();
    const facts = await getPillarFacts('u1', { wellness: false });
    expect(facts.wellness).toBe('Not available on under-18 accounts');
    expect(reads).not.toContain('wellness_readiness');
  });
  it('the dashboard drops the Wellness pillar card when blocked', () => {
    const src = read('src/app/(dashboard)/dashboard/page.tsx');
    expect(src).toContain("p.key !== 'wellness' || !adultFeaturesBlocked(audience)");
  });
});

describe('Home Today row', () => {
  it('only offers Ask Coach AI to someone who may use it', () => {
    const src = read('src/components/home/TodayPlayer.tsx');
    const row = src.indexOf('data-today-row="coach-ai"');
    expect(row).toBeGreaterThan(-1);
    expect(src.lastIndexOf('{coachAiOpen && (', row)).toBeGreaterThan(-1);
    // no other route to Coach AI or to the plan upsell for ineligible accounts
    expect(src.lastIndexOf('{coachAiOpen && (', row)).toBeGreaterThan(src.lastIndexOf('</Link>', row));
    expect(src).toContain('adultFeatureAccess(userId)');
  });
});

describe('Development page', () => {
  it('only offers the Coach AI entry to someone who may use it', () => {
    const src = read('src/app/(dashboard)/development/page.tsx');
    const at = src.indexOf('href="/companion"');
    expect(src.lastIndexOf('{coachAiOpen && (', at)).toBeGreaterThan(-1);
    expect(src).toContain('adultFeatureAccess(user.id)');
  });
});

describe('every link to Wellness or Coach AI is either guarded or on a page that is', () => {
  it('lists the places that link to them, so a new one is noticed', () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) { if (!['__tests__', 'node_modules'].includes(e.name)) walk(rel); continue; }
        if (!/\.(ts|tsx)$/.test(e.name)) continue;
        const text = read(rel);
        if (/href[=:]\s*[{]?\s*['"`]\/(companion|wellness)\b/.test(text)) hits.push(rel);
      }
    };
    walk('src');
    // Reviewed in JUNIOR_ACCESS_SECURITY_QA.md. A new entry here needs the same review.
    expect(hits.sort()).toMatchSnapshot();
  });
});
