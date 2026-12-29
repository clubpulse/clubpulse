// The launch structure: the footer follows the role being viewed. A junior has no Community tab.
// Fixtures stay behind their flag. The menu and role pages hold only launch tools.
import { bottomLinksFor } from '@/lib/nav/bottom';
import { buildAudience, menuFor, isParked } from '@/lib/nav/menu';
import { pillarCounts, pillarSections } from '@/lib/nav/pillars';
import { roleTools, ROLE_PAGES, rolePagesFor } from '@/lib/nav/role-pages';
import { LAUNCH_HREFS } from '@/lib/flags';
import fs from 'fs';
import path from 'path';

const FLAGS = ['FIXTURES', 'CLUB_TAB', 'CLUB_PAYMENTS', 'UMPIRE', 'EXTRA_TABS'].map((k) => `NEXT_PUBLIC_${k}_ENABLED`);
const clear = () => FLAGS.forEach((f) => { delete process.env[f]; });
beforeEach(clear);
afterAll(clear);

const aud = (userRoles: string[], extra: Partial<{ memberRoles: string[]; junior: boolean; admin: boolean }> = {}) =>
  buildAudience({ userRoles, memberRoles: [], junior: false, admin: false, ...extra });
const labels = (a: ReturnType<typeof aud>) => bottomLinksFor(a).map((l) => l.label);
const PLAYER_BAR = ['Home', 'Analysis', 'Community', 'Wellness', 'Academy'];
const COACH_BAR = ['Students', 'Reviews', 'Sessions', 'Messages', 'Community'];

describe('launch bottom bar', () => {
  it('is Home, Analysis, Community, Wellness and Academy for a player, including one who also coaches', () => {
    expect(labels(aud(['player']))).toEqual(PLAYER_BAR);
    expect(labels(aud(['player', 'coach']))).toEqual(PLAYER_BAR);
  });

  it('gives a coach, a parent and a club admin their own tabs', () => {
    expect(labels(aud(['coach']))).toEqual(COACH_BAR);
    expect(labels(aud(['parent']))).toEqual(['My Juniors', 'Progress', 'Messages', 'Community', 'Safety']);
    expect(labels(aud([], { admin: true }))).toEqual(['Home', 'Members', 'Coaches', 'Welfare', 'Community']);
  });

  it('follows the role being viewed when someone holds more than one', () => {
    const both = aud(['player', 'coach']);
    expect(bottomLinksFor(both, 'coach').map((l) => l.label)).toEqual(COACH_BAR);
    expect(bottomLinksFor(both, 'player').map((l) => l.label)).toEqual(PLAYER_BAR);
  });

  it('has no Community for a junior and keeps Wellness, which the server gates (RC1-C)', () => {
    expect(labels(aud(['player'], { junior: true }))).toEqual(['Home', 'Analysis', 'Wellness', 'Academy']);
    expect(labels(aud([], { junior: true }))).not.toContain('Community');
    expect(labels(aud(['player'], { junior: true }))).toContain('Wellness');
  });

  it('keeps Profile, Fixtures and club admin off the player bar', () => {
    for (const a of [aud(['player']), aud(['parent']), aud(['coach']), aud([], { junior: true })]) {
      const hrefs = bottomLinksFor(a).map((l) => l.href.split('?')[0]);
      for (const bad of ['/profile', '/match-day', '/admin/club', '/admin/club/members', '/admin/club/finance', '/marketplace', '/noticeboard']) expect(hrefs).not.toContain(bad);
    }
    expect(bottomLinksFor(aud([], { admin: true })).map((l) => l.href)).toEqual(expect.arrayContaining(['/admin/club/members', '/admin/club/safeguarding']));
    expect(bottomLinksFor(aud([], { admin: true })).map((l) => l.href)).not.toContain('/admin/club/finance');
  });

  it('keeps Fixtures off the bar: they sit under Home > Schedule', () => {
    process.env.NEXT_PUBLIC_FIXTURES_ENABLED = 'true';
    expect(labels(aud(['player']))).not.toContain('Fixtures');
  });
});

describe('launch menu', () => {
  const all = (a: ReturnType<typeof aud>) => menuFor(a, { community: true }).flatMap((g) => g.links.map((l) => l.href));
  const closed = (a: ReturnType<typeof aud>) => menuFor(a).flatMap((g) => g.links.map((l) => l.href));

  it('holds only launch pages for a player, coach, parent and club admin', () => {
    for (const a of [aud(['player']), aud(['coach']), aud(['parent']), aud([], { admin: true }), aud(['player'], { admin: true })]) {
      for (const href of closed(a)) expect(LAUNCH_HREFS).toContain(href);
    }
  });

  it('hides the fixtures, payments, volunteering, raffles and umpire pages', () => {
    const player = all(aud(['player', 'coach', 'parent', 'volunteer']));
    for (const href of ['/match-day', '/availability', '/team-selection', '/season-wrap', '/finance', '/fee-offset', '/volunteer', '/raffle', '/scratch-cards', '/auction']) {
      expect(player).not.toContain(href);
      expect(isParked(href)).toBe(true);
    }
    expect(all(aud([], { admin: true }))).not.toContain('/admin/club/finance');
  });

  it('keeps Feed and Net Challenges for an adult while the network flag is off', () => {
    for (const a of [aud(['player']), aud(['coach'])]) {
      const community = menuFor(a).find((g) => g.key === 'community');
      expect(community?.links.map((l) => [l.href, l.label])).toEqual([
        ['/community/feed', 'Feed'],
        ['/community/challenges', 'Net Challenges'],
      ]);
      expect(pillarSections('community', a).flatMap((s) => s.links.map((l) => l.href))).toEqual(['/community/feed', '/community/challenges']);
    }
    const parent = aud(['parent']);
    expect(menuFor(parent).find((g) => g.key === 'community')?.links.map((l) => [l.href, l.label])).toEqual([
      ['/community/feed', 'Feed'],
      ['/community/challenges', 'Net Challenges'],
      ['/parent/juniors', 'My Juniors'],
    ]);
    expect(pillarSections('community', parent).flatMap((s) => s.links.map((l) => l.href))).toEqual(['/community/feed', '/community/challenges', '/parent/juniors']);
    expect(pillarCounts(aud(['player'])).community).toBe(2);
    const junior = aud(['player'], { junior: true });
    expect(menuFor(junior).flatMap((g) => g.links.map((l) => l.href)).filter((h) => h.startsWith('/community'))).toEqual([]);
    expect(pillarSections('community', junior)).toEqual([]);
    expect(pillarCounts(junior).community).toBe(0);
    expect(bottomLinksFor(junior).map((l) => l.href)).not.toContain('/community');
    expect(menuFor(aud(['player'])).flatMap((g) => g.links.map((l) => l.href))).toEqual(expect.arrayContaining(['/analyse', '/academy/plan', '/wellness/skills']));
    expect(menuFor(aud(['player'])).flatMap((g) => g.links.map((l) => l.href))).not.toContain('/community/near');
  });

  it('with the network option on, shows the community network and still hides other extras', () => {
    const player = all(aud(['player']));
    expect(player.filter((h) => h.startsWith('/community'))).toEqual(expect.arrayContaining([
      '/community/feed', '/community/challenges', '/community/partnerships', '/community/clubs', '/community/near', '/community/notifications',
    ]));
    expect(player).toContain('/community/partnerships?view=find&want=coach&role=coach');
    expect(player).not.toContain('/noticeboard');
    expect(player).toContain('/marketplace');
    expect(player).toContain('/kit-discounts');
    expect(player).not.toContain('/clubhouse');
    const coach = all(aud(['coach'])).filter((h) => h.startsWith('/community') || h.includes('partnerships?'));
    expect(coach).not.toContain('/community/partnerships?view=find&want=coach&role=coach');
    expect(isParked('/community/near')).toBe(true);
    expect(isParked('/community/challenges')).toBe(false);
    expect(isParked('/community/feed')).toBe(false);
  });

  it('brings everything back with the extra-tabs flag, nothing deleted', () => {
    process.env.NEXT_PUBLIC_EXTRA_TABS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_FIXTURES_ENABLED = 'true';
    process.env.NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED = 'true';
    expect(all(aud(['player']))).toEqual(expect.arrayContaining(['/match-day', '/finance', '/marketplace']));
  });
});

describe('role pages at launch', () => {
  it('names the role, and a club admin is "Club Admin", not a club', () => {
    expect(ROLE_PAGES.player.title).toBe('Player');
    expect(ROLE_PAGES.coach.title).toBe('Coach');
    expect(ROLE_PAGES.parent.title).toBe('Parent');
    expect(ROLE_PAGES.admin.title).toBe('Club Admin');
    expect(rolePagesFor(aud([], { admin: true })).map((p) => p.title)).toEqual(['Club Admin']);
  });

  it('features only launch tools on every role page', () => {
    for (const [role, a] of [['player', aud(['player'])], ['coach', aud(['coach'])], ['parent', aud(['parent'])], ['admin', aud([], { admin: true })]] as const) {
      for (const tool of roleTools(role, a)) expect(LAUNCH_HREFS).toContain(tool.href);
    }
    expect(roleTools('parent', aud(['parent'])).map((t) => t.href)).not.toEqual(expect.arrayContaining(['/finance', '/fee-offset', '/match-day']));
    expect(roleTools('coach', aud(['coach'])).map((t) => t.href)).not.toContain('/wellness/team');
  });
});

describe('direct addresses', () => {
  const { isParkedPath } = jest.requireActual('@/lib/nav/menu') as typeof import('@/lib/nav/menu');
  it('sends parked pages home, including pages below them, and leaves launch pages alone', () => {
    for (const p of ['/match-day', '/match-day/abc', '/finance', '/fee-offset', '/auction', '/admin/club/finance', '/admin/club/availability', '/volunteer']) expect(isParkedPath(p)).toBe(true);
    for (const p of ['/dashboard', '/analyse', '/academy/plan', '/wellbeing', '/community', '/community/feed', '/community/challenges', '/admin/club', '/admin/club/members', '/profile', '/player', '/parent', '/marketplace', '/kit-discounts', '/launch-scores']) expect(isParkedPath(p)).toBe(false);
  });
  it('opens them again behind the flags', () => {
    process.env.NEXT_PUBLIC_EXTRA_TABS_ENABLED = 'true'; process.env.NEXT_PUBLIC_FIXTURES_ENABLED = 'true'; process.env.NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED = 'true';
    expect(isParkedPath('/match-day')).toBe(false);
    expect(isParkedPath('/finance')).toBe(false);
  });
});

describe('the app tab bar', () => {
  const layout = fs.readFileSync(path.join(__dirname, '../../expo/app/(tabs)/_layout.tsx'), 'utf8');
  it('is Home plus the role\'s own tabs, and the app footer follows the role being viewed', () => {
    expect(layout).toMatch(/title: 'Home'/);
    expect(layout).not.toMatch(/Home Ground/);
    expect(layout).toMatch(/tabsFor\(role, \{ junior: isJunior \}\)/);
    expect(layout).not.toMatch(/isJunior && pillar\.key === 'community'/);
    expect(fs.readFileSync(path.join(__dirname, '../../expo/lib/roleTabs.ts'), 'utf8')).toMatch(/name: 'clips'/);
    expect(fs.readFileSync(path.join(__dirname, '../../expo/lib/roleTabs.ts'), 'utf8')).toMatch(/name: 'children'/);
    expect(fs.readFileSync(path.join(__dirname, '../../expo/lib/roleTabs.ts'), 'utf8')).toMatch(/name: 'welfare'/);
  });
});
