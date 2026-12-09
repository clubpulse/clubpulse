// Partnerships (was Connections, My Squad and Find a Teammate), Applause (was Like) and Open to a new club.
// The rules did not change; the names and where things sit did. Club names are made up.
import fs from 'node:fs';
import path from 'node:path';
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: async () => ({ status: 'live' }) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: { id: req.headers.get('x-test-user') } }) }));
const redirect = jest.fn((to: string) => { throw new Error(`REDIRECT ${to}`); });
jest.mock('next/navigation', () => ({ redirect: (to: string) => redirect(to) }));
(global as unknown as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({ ok: true });

import { NextRequest } from 'next/server';
import { getNearby, getConnections, toggleLike } from '@/lib/community/service';
import { matchesFilters } from '@/lib/community/rules';
import { filtersFrom } from '@/lib/community/filters';
import { NETWORK_LINKS } from '@/lib/nav/menu';
import * as connectionsApi from '@/app/api/community/connections/route';
import { GET as nearbyGET } from '@/app/api/community/nearby/route';
import ConnectionsPage from '@/app/(dashboard)/community/connections/page';
import MatchPage from '@/app/(dashboard)/community/match/page';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, name: string, dob: string | null) => ({ id, full_name: name, display_name: null, date_of_birth: dob, push_token: null });

const world = (extra: Record<string, Record<string, unknown>[]> = {}) => memdb.reset({
  clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }],
  club_members: [member('ada'), member('ben'), member('cat'), member('kid', { is_junior: true })],
  profiles: [profile('ada', 'Ada Adult', '1985-01-01'), profile('ben', 'Ben Adult', '1990-05-05'), profile('cat', 'Cat Adult', '1992-02-02'), profile('kid', 'Kid Junior', '2012-06-01')],
  dbs_checks: [], community_blocks: [], child_profiles: [], guardian_consents: [], community_passes: [],
  community_connections: [{ id: 'ab', requester_id: 'ada', addressee_id: 'ben', status: 'accepted', created_at: '2026-01-01' }],
  community_profiles: [
    { user_id: 'ben', headline: 'Spinner', looking_for: ['club'], open_to_club: true, standard: 'club', availability: [] },
    { user_id: 'cat', headline: 'Keeper', looking_for: ['club'], open_to_club: false, standard: 'club', availability: [] },
    { user_id: 'kid', headline: 'Young bat', looking_for: ['club'], open_to_club: true, standard: 'club', availability: [] },
  ],
  community_posts: [{ id: 'p1', author_id: 'ben', status: 'live', body: 'Nets today', created_at: '2026-01-02', club_id: 'c1' }],
  community_post_likes: [], community_notifications: [], community_follows: [],
  ...extra,
});
beforeEach(() => { world(); redirect.mockClear(); process.env.COMMUNITY_ENABLED = 'true'; delete process.env.COMMUNITY_JUNIORS_ENABLED; });
afterAll(() => { delete process.env.COMMUNITY_ENABLED; });

describe('Partnerships: old addresses keep working', () => {
  it('sends the old Connections page to My Partnerships', () => {
    expect(() => ConnectionsPage()).toThrow('REDIRECT /community/partnerships?view=mine');
  });
  it('sends the old Find a teammate page to Find a Partner and keeps the filters in the link', async () => {
    await expect(MatchPage({ searchParams: Promise.resolve({ want: 'coach', role: 'coach', standard: 'club', open: '1', junk: 'x' }) })).rejects.toThrow(/REDIRECT \/community\/partnerships\?view=find/);
    const to = String(redirect.mock.calls[0][0]);
    expect(to).toContain('want=coach'); expect(to).toContain('role=coach'); expect(to).toContain('standard=club'); expect(to).toContain('open=1'); expect(to).not.toContain('junk');
  });
  it('has the new Partnerships page with both views', () => {
    const page = read('src/app/(dashboard)/community/partnerships/page.tsx');
    expect(page).toContain('My Partnerships'); expect(page).toContain('Find a Partner');
    expect(fs.existsSync(path.join(process.cwd(), 'src/components/community/MyPartnerships.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), 'src/components/community/FindAPartner.tsx'))).toBe(true);
  });
  it('keeps the connections API and its two methods as they were', async () => {
    expect(typeof connectionsApi.GET).toBe('function'); expect(typeof connectionsApi.POST).toBe('function');
    const res = await connectionsApi.GET(new NextRequest('http://localhost/api/community/connections', { headers: { 'x-test-user': 'ada' } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.connections.map((c: { person: { id: string } }) => c.person.id)).toEqual(['ben']);
  });
  it('gives My Partnerships only accepted, mutual Partnerships to message', async () => {
    const r = await getConnections('ada');
    expect(r.success && r.data.filter((x) => x.state === 'connected').map((x) => x.id)).toEqual(['ab']);
  });
  it('shows one Partnerships entry in the menu and none of the old names', () => {
    const labels = NETWORK_LINKS.map((l) => l.label);
    expect(labels).toContain('Partnerships'); expect(labels).toContain('My Player Card');
    for (const old of ['Connections', 'Find a Teammate', 'My Community Profile', 'My Squad']) expect(labels).not.toContain(old);
    expect(NETWORK_LINKS.every((l) => !/^\/community\/(connections|match)/.test(l.href))).toBe(true);
  });
  it('uses the same names on the phone', () => {
    const layout = read('expo/app/_layout.tsx');
    expect(layout).toContain("screen('Partnerships')"); expect(layout).toContain("screen('Player Card')"); expect(layout).toContain("screen('Messages')"); expect(layout).toContain("screen('Club Page')");
    for (const old of ['My Squad', 'Scorecard', 'Mid-Pitch Chat']) expect(layout).not.toContain(`screen('${old}')`);
    const screen = read('expo/app/community/partnerships.tsx');
    expect(screen).toContain('My Partnerships'); expect(screen).toContain('Find a Partner');
    expect(read('expo/app/community/connections.tsx')).toContain('/community/partnerships?view=mine');
    expect(read('expo/app/community/nearby.tsx')).toContain('/community/partnerships?view=find');
  });
  it('gives the phone a Follow button on club cards and on the Club Page', () => {
    expect(read('expo/app/community/club-page.tsx')).toContain('/api/community/follow');
    expect(read('expo/app/community/clubs-nearby.tsx')).toContain('Follow club');
  });
  it('is written up in COMMUNITY.md and PARITY.md with the new names', () => {
    for (const f of ['COMMUNITY.md', 'expo/PARITY.md']) { const t = read(f); for (const n of ['Player Card', 'Partnerships', 'Applause', 'Club Pages']) expect(t).toContain(n); }
    expect(read('COMMUNITY.md')).toContain('Career Innings');
  });
  it('has no em-dashes or emojis in the new copy', () => {
    for (const f of ['expo/app/community/partnerships.tsx', 'expo/app/community/club-page.tsx', 'expo/components/MyPartnerships.tsx', 'expo/components/FindAPartner.tsx', 'expo/components/ApplauseIcon.tsx', 'expo/components/SeasonsEditor.tsx', 'src/components/community/MyPartnerships.tsx', 'src/components/community/FindAPartner.tsx', 'src/components/community/CareerInnings.tsx', 'src/app/(dashboard)/community/partnerships/page.tsx']) {
      expect(read(f)).not.toMatch(/—|\p{Extended_Pictographic}/u);
    }
  });
});

describe('Open to a new club', () => {
  it('is a filter that keeps only people who said so', () => {
    const card = { roles: ['player'], standard: null, availability: [], miles: null };
    expect(matchesFilters({ ...card, openToClub: true }, { openToClub: true })).toBe(true);
    expect(matchesFilters({ ...card, openToClub: false }, { openToClub: true })).toBe(false);
    expect(matchesFilters(card, { openToClub: true })).toBe(false);
    expect(matchesFilters({ ...card, openToClub: false }, {})).toBe(true);
  });
  it('is read from the link only when it is exactly 1', () => {
    expect(filtersFrom((k) => (k === 'open' ? '1' : null))).toEqual({ openToClub: true });
    expect(filtersFrom((k) => (k === 'open' ? 'yes' : null))).toEqual({});
  });
  it('narrows Find a Partner, for adults, and never adds a junior', async () => {
    const all = await getNearby('ada', 'club', null);
    expect(all.success && all.data.people.map((p) => p.id).sort()).toEqual(['cat']); // ben is already a Partner
    world({ community_connections: [] });
    const open = await getNearby('ada', 'club', null, { openToClub: true });
    expect(open.success && open.data.people.map((p) => p.id)).toEqual(['ben']);
    expect(open.success && open.data.people.some((p) => p.id === 'kid')).toBe(false);
  });
  it('works through the nearby API with open=1', async () => {
    world({ community_connections: [] });
    const res = await nearbyGET(new NextRequest('http://localhost/api/community/nearby?scope=club&open=1', { headers: { 'x-test-user': 'ada' } }));
    expect((await res.json()).people.map((p: { id: string }) => p.id)).toEqual(['ben']);
  });
});

describe('Applause', () => {
  it('is one per person per post: a second tap takes it back', async () => {
    expect(await toggleLike('ada', 'p1')).toEqual({ success: true, data: { liked: true } });
    expect(memdb.writes.filter((w) => w.table === 'community_post_likes' && w.op === 'insert')).toHaveLength(1);
    world({ community_post_likes: [{ post_id: 'p1', user_id: 'ada' }] });
    expect(await toggleLike('ada', 'p1')).toEqual({ success: true, data: { liked: false } });
    expect(memdb.writes.filter((w) => w.table === 'community_post_likes' && w.op === 'delete')).toHaveLength(1);
    expect(memdb.writes.filter((w) => w.table === 'community_notifications')).toHaveLength(0); // taking it back tells nobody
  });
  it('tells the author once, with the name between two adults', async () => {
    await toggleLike('ada', 'p1');
    const n = memdb.writes.find((w) => w.table === 'community_notifications')!.row as Record<string, unknown>;
    expect(n).toMatchObject({ user_id: 'ben', kind: 'applause', title: 'Applause for your post', body: 'Ada Adult gave your post Applause.', data: { postId: 'p1', from: 'ada' } });
  });
  it('does not tell the author a second time for the same person and post', async () => {
    world({ community_notifications: [{ id: 'n1', user_id: 'ben', kind: 'applause', title: 'x', body: null, data: { postId: 'p1', from: 'ada' } }] });
    await toggleLike('ada', 'p1');
    expect(memdb.writes.filter((w) => w.table === 'community_notifications')).toHaveLength(0);
  });
  it('says nothing about your own post', async () => {
    await toggleLike('ben', 'p1');
    expect(memdb.writes.filter((w) => w.table === 'community_notifications')).toHaveLength(0);
  });
  it('is closed to a junior, and an adult cannot applaud a junior\'s post, as before', async () => {
    expect((await toggleLike('kid', 'p1')).success).toBe(false);
    world({ community_posts: [{ id: 'p2', author_id: 'kid', status: 'live', body: 'Nets', created_at: '2026-01-02', club_id: 'c1' }] });
    expect(await toggleLike('ada', 'p2')).toEqual({ success: false, error: 'Post not found.' });
    expect(memdb.writes).toHaveLength(0);
  });
  it('is called Applause on the website, the phone and in notifications, and the API route is unchanged', () => {
    expect(read('src/components/community/Feed.tsx')).toContain('Applaud');
    expect(read('src/components/community/Feed.tsx')).not.toMatch(/'Like'|Unlike/);
    expect(read('expo/app/community/feed.tsx')).toContain('Give Applause');
    expect(read('expo/app/community/feed.tsx')).toContain('ApplauseIcon');
    expect(read('expo/app/community/feed.tsx')).not.toMatch(/'Unlike'|'Like'/);
    expect(fs.existsSync(path.join(process.cwd(), 'src/app/api/community/posts/[id]/like/route.ts'))).toBe(true);
    expect(read('src/lib/community/notify.ts')).toContain("'applause'");
    expect(read('supabase/migrations/20261209000001_player_card.sql')).toContain("'applause'");
  });
});
