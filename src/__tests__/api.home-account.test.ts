// The two routes the Expo app uses for launch parity: the four Home cards, and whether the account is locked.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null }) }));
const getHomeCards = jest.fn(async (role: string) => [{ key: 'k', title: `${role} card`, headline: 'h', detail: 'd', href: '/play', cta: 'Go', empty: false }]);
jest.mock('@/lib/home/cards', () => ({ getHomeCards: (...a: unknown[]) => getHomeCards(...(a as [string])), getParentChildren: async () => [{ id: 'c1', name: 'Alex S.' }] }));

import { NextRequest } from 'next/server';
import { GET as cards } from '@/app/api/home/cards/route';
import { GET as lock } from '@/app/api/account/lock/route';

const years = (n: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - n); d.setUTCDate(d.getUTCDate() - 3); return d.toISOString().slice(0, 10); };
const req = (path: string, user?: string) => new NextRequest(`http://localhost${path}`, { headers: user ? { 'x-test-user': user } : {} });
const world = () => memdb.reset({
  club_members: [], child_profiles: [], guardian_consents: [], consent_records: [],
  profiles: [{ id: 'grown', date_of_birth: years(30) }, { id: 'kid', date_of_birth: years(15) }],
});
afterEach(() => { delete process.env.UNDER_18_LOCK_ENABLED; getHomeCards.mockClear(); });

describe('GET /api/home/cards', () => {
  it('needs a signed-in person and a known role', async () => {
    world();
    expect((await cards(req('/api/home/cards?role=player'))).status).toBe(401);
    expect((await cards(req('/api/home/cards?role=volunteer', 'grown'))).status).toBe(400);
    expect(getHomeCards).not.toHaveBeenCalled();
  });
  it('returns the cards for the caller and role only', async () => {
    world();
    const res = await cards(req('/api/home/cards?role=coach', 'grown'));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ role: 'coach', cards: [{ title: 'coach card' }] });
    expect(getHomeCards).toHaveBeenCalledWith('coach', 'grown', { child: null });
  });
  it('sends a parent their children for the switcher, and nobody else', async () => {
    world();
    expect((await (await cards(req('/api/home/cards?role=parent', 'grown'))).json()).children).toEqual([{ id: 'c1', name: 'Alex S.' }]);
    expect((await (await cards(req('/api/home/cards?role=player', 'grown'))).json()).children).toBeUndefined();
  });
  it('passes a child id only when it looks like an id', async () => {
    world();
    await cards(req('/api/home/cards?role=parent&child=not-an-id', 'grown'));
    expect(getHomeCards).toHaveBeenLastCalledWith('parent', 'grown', { child: null });
    const id = '3f2b1c9a-1111-4222-8333-444455556666';
    await cards(req(`/api/home/cards?role=parent&child=${id}`, 'grown'));
    expect(getHomeCards).toHaveBeenLastCalledWith('parent', 'grown', { child: id });
  });
  it('refuses a locked account when the lock flag is on, and does not when it is off', async () => {
    world();
    expect((await cards(req('/api/home/cards?role=player', 'kid'))).status).toBe(200);
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    const res = await cards(req('/api/home/cards?role=player', 'kid'));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ locked: true, reason: 'needs_parent' });
    expect((await cards(req('/api/home/cards?role=player', 'grown'))).status).toBe(200);
  });
});

describe('GET /api/account/lock', () => {
  it('needs a signed-in person', async () => { world(); expect((await lock(req('/api/account/lock'))).status).toBe(401); });
  it('says not locked while the flag is off, even for an unlinked under-18', async () => {
    world();
    expect(await (await lock(req('/api/account/lock', 'kid'))).json()).toEqual({ locked: false, reason: null, junior: false, message: null });
  });
  it('says locked, with the reason and message, for an unlinked under-18 when the flag is on', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    const body = await (await lock(req('/api/account/lock', 'kid'))).json();
    expect(body).toMatchObject({ locked: true, reason: 'needs_parent', junior: true });
    expect(typeof body.message).toBe('string');
  });
  it('says open for an adult, locks a missing date of birth, and leaves a club-marked adult open', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect((await (await lock(req('/api/account/lock', 'grown'))).json()).locked).toBe(false);
    memdb.tables.profiles.push({ id: 'nodob', date_of_birth: null }, { id: 'marked', date_of_birth: null });
    expect(await (await lock(req('/api/account/lock', 'nodob'))).json()).toMatchObject({ locked: true, reason: 'needs_dob' });
    memdb.tables.club_members.push({ user_id: 'marked', club_id: 'c1', is_junior: false, is_active: true });
    expect(await (await lock(req('/api/account/lock', 'marked'))).json()).toMatchObject({ locked: false, reason: 'needs_dob' });
  });
  it('locks when there is no profile yet, and stays open if the lookup itself fails', async () => {
    memdb.reset({}); process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect(await (await lock(req('/api/account/lock', 'grown'))).json()).toMatchObject({ locked: true, reason: 'needs_dob' });
    memdb.tables = null as never;
    try {
      const res = await lock(req('/api/account/lock', 'grown'));
      expect(res.status).toBe(200);
      expect((await res.json()).locked).toBe(false);
    } finally {
      memdb.reset({});
    }
  });
});
