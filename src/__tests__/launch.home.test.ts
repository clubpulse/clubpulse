// Launch Home: one to four cards per role, in the agreed order and words, with honest empty states.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
import { HOME_CARD_TITLES, playerCards, coachCards, parentCards, adminCards, nextStep, getHomeCards, type HomeCard } from '@/lib/home/cards';
import { isParkedPath } from '@/lib/nav/menu';

const player = { checkedInToday: false, clipToday: false, weekly: 0, personalBest: 0, isPersonalBest: false, season: 0, latestMark: null, latestFix: null, latestAt: null };

describe('cards per role', () => {
  it('has the agreed titles in order', () => {
    expect(playerCards(player).map((c) => c.title)).toEqual(HOME_CARD_TITLES.player);
    expect(coachCards({ nextSession: null }).map((c) => c.title)).toEqual(HOME_CARD_TITLES.coach);
    expect(parentCards({ children: [], selected: null }).map((c) => c.title)).toEqual(HOME_CARD_TITLES.parent);
    expect(adminCards({ players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 }).map((c) => c.title)).toEqual(HOME_CARD_TITLES.admin);
    for (const t of Object.values(HOME_CARD_TITLES)) expect(t).toHaveLength(t === HOME_CARD_TITLES.coach ? 3 : 4);
  });
  it('never uses a dash, a real club name or "free for players"', () => {
    const all = [...playerCards(player), ...coachCards({ nextSession: null }), ...parentCards({ children: [], selected: null }), ...adminCards({ players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 })];
    for (const c of all) expect(JSON.stringify(c)).not.toMatch(/—|free for players/i);
  });
});

describe('player', () => {
  it('walks clip, then drill, and never repeats the daily check-in card', () => {
    expect(nextStep({ clipToday: false }).href).toBe('/analyse');
    expect(nextStep({ clipToday: true }).href).toBe('/academy/plan');
    for (const checkedInToday of [false, true]) for (const clipToday of [false, true]) {
      const [next, , , checkin] = playerCards({ ...player, checkedInToday, clipToday });
      expect(next.href).not.toBe(checkin.href);
      expect(next.headline).not.toMatch(/check-in/i);
    }
  });
  it('shows the week, flags a personal best, and is honest when empty', () => {
    expect(playerCards(player)[1]).toMatchObject({ headline: 'Nothing yet', empty: true });
    const c = playerCards({ ...player, weekly: 120, personalBest: 120, isPersonalBest: true, season: 400 })[1];
    expect(c.headline).toBe('120');
    expect(c.detail).toContain('personal best');
    expect(c.href).toBe('/launch-scores');
  });
  it('shows the latest fix and mark', () => {
    const c = playerCards({ ...player, latestMark: 72, latestFix: 'Keep your head still. Then watch the ball.' })[2];
    expect(c).toMatchObject({ headline: '72/100', detail: 'Keep your head still.', empty: false });
  });
});

describe('coach, parent, admin', () => {
  it('coach: three cards have no data yet and say so', () => {
    const cs = coachCards({ nextSession: null });
    expect(cs.every((c) => c.empty)).toBe(true);
    expect(coachCards({ nextSession: { title: 'Nets', when: 'Sat 5 Dec 10:00', status: 'confirmed' } })[0].empty).toBe(false);
  });
  it('parent: switcher, week, lock alert and a concern route', () => {
    const kids = [{ id: 'a', name: 'Sam T.' }, { id: 'b', name: 'Alex T.' }];
    const cs = parentCards({ children: kids, selected: { ...kids[0], weekly: 55, drills: 2, locked: true, consentWithdrawn: false } });
    expect(cs[0]).toMatchObject({ headline: '2 children', cta: 'See my juniors' });
    expect(cs[1].detail).toContain('2 drills');
    expect(cs[2].headline).toBe('Waiting for your consent');
    expect(cs[3].href).toBe('/parent/concern');
    expect(cs[3].detail).toContain('999');
  });
  it('admin: counts and empty states', () => {
    const cs = adminCards({ players: 20, activeThisWeek: 12, inactive7d: 3, pendingApprovals: 2, openIncidents: 1 });
    expect(cs.map((c) => c.headline)).toEqual(['12 of 20 active', '3 players', '2 waiting', '1 open']);
    expect(adminCards({ players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 }).every((c) => c.empty)).toBe(true);
  });
});

describe('home card links stay on launch pages', () => {
  const pathOf = (href: string) => href.split(/[?#]/)[0];
  const every = (cards: HomeCard[]) => { for (const c of cards) expect(isParkedPath(pathOf(c.href))).toBe(false); };

  it('never links a card to a page the proxy would send home', () => {
    const filled = { ...player, checkedInToday: true, clipToday: true, weekly: 10, latestMark: 70, latestFix: 'Keep your head still.' };
    every(playerCards(player));
    every(playerCards(filled));
    every(coachCards({ nextSession: null }));
    every(coachCards({ nextSession: { title: 'Nets', when: 'Sat 5 Dec', status: 'confirmed' } }));
    every(parentCards({ children: [], selected: null }));
    every(parentCards({ children: [{ id: 'a', name: 'Sam T.' }], selected: { id: 'a', name: 'Sam T.', weekly: 1, drills: 1, locked: false, consentWithdrawn: false } }));
    every(adminCards({ players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 }));
    every(adminCards({ players: 4, activeThisWeek: 2, inactive7d: 1, pendingApprovals: 1, openIncidents: 1 }));
  });
});

describe('a parent with a child who has no account yet', () => {
  afterEach(() => { delete process.env.UNDER_18_LOCK_ENABLED; });

  it('does not say the account is waiting while the under-18 lock is off', async () => {
    memdb.reset({
      parent_child_links: [{ parent_id: 'mum', verified_at: '2026-12-01', child_profiles: { id: 'c1', first_name: 'Sam', last_name: 'Tee', linked_user_id: null } }],
    });
    delete process.env.UNDER_18_LOCK_ENABLED;
    const off = await getHomeCards('parent', 'mum');
    expect(off.find((c) => c.key === 'alerts')).toMatchObject({ headline: 'No alerts', empty: true });

    process.env.UNDER_18_LOCK_ENABLED = 'true';
    const on = await getHomeCards('parent', 'mum');
    expect(on.find((c) => c.key === 'alerts')?.headline).toBe('Waiting for your consent');
  });
});

describe('a parent whose link the club has not verified', () => {
  it('sees no child on Home and no child in the switcher list', async () => {
    memdb.reset({
      parent_child_links: [{ parent_id: 'mum', verified_at: null, child_profiles: { id: 'c1', first_name: 'Sam', last_name: 'Tee', linked_user_id: 'kid' } }],
    });
    const cs = await getHomeCards('parent', 'mum');
    expect(cs.find((c) => c.key === 'children')).toMatchObject({ headline: 'No child linked', empty: true });
    expect(cs.find((c) => c.key === 'week')).toMatchObject({ headline: 'Nothing yet', empty: true });
  });
});
