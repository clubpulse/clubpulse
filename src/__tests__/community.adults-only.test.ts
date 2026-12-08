// Community open for adults only: COMMUNITY_ENABLED=true and COMMUNITY_JUNIORS_ENABLED unset. Adults use every part.
// Under-18s (by a club's mark or by date of birth) are refused by the service layer and the API routes, not only the
// screens. A missing date of birth still refuses someone with no club membership. A club that has marked every active
// membership adult does not. COMMUNITY_JUNIOR_DMS and COMMUNITY_CROSSBAND_ENABLED change nothing while juniors are off.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: async () => ({ status: 'live' }) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: { id: req.headers.get('x-test-user') } }) }));
(global as unknown as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({ ok: true });

import { NextRequest } from 'next/server';
import {
  communityOpen, juniorsOpen, juniorMessagingOpen, JUNIORS_OFF, JUNIOR_DMS_OFF, getFeed, createPost, getNearby, getConnections, getMessages, sendMessage,
  holdFor, people, report, block,
} from '@/lib/community/service';
import { HOLD_NEEDS_DOB } from '@/lib/community/age';
import { createSession, cancelSession, joinSession, listSessions } from '@/lib/community/sessions';
import { listShortages, postShortage, replyToShortage, closeShortage } from '@/lib/community/shortages';
import { crossBandOpen, requestJunior } from '@/lib/community/guardian';
import { getNotifications, markRead } from '@/lib/community/notify';
import { GET as notificationsGET, POST as notificationsPOST } from '@/app/api/community/notifications/route';
import { GET as nearbyGET } from '@/app/api/community/nearby/route';
import { GET as messagesGET, POST as messagesPOST } from '@/app/api/community/messages/[id]/route';
import { GET as feedGET } from '@/app/api/community/feed/route';
import { GET as connectionsGET } from '@/app/api/community/connections/route';
import { GET as shortagesGET } from '@/app/api/community/shortages/route';
import { GET as sessionsGET } from '@/app/api/community/sessions/route';
import { GET as approvalsGET } from '@/app/api/community/approvals/route';
import { createAdminClient } from '@/lib/supabase/admin';

const soon = () => new Date(Date.now() + 3 * 86400000).toISOString();
const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, name: string, dob: string | null) => ({ id, full_name: name, display_name: null, date_of_birth: dob, push_token: null });
const admin = () => createAdminClient() as never;

// ada, ben: adults. coach: adult staff. markedKid: club-marked junior. dobKid: under 18 by date of birth only (not marked).
// noDob: club-marked adult (is_junior false) with no date of birth. turning18: exactly 18 today, so an adult.
const eighteenToday = () => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - 18); return d.toISOString().slice(0, 10); };
const world = () => memdb.reset({
  clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }],
  club_members: [member('ada'), member('ben'), member('coach', { role: 'club_admin' }), member('markedKid', { is_junior: true }), member('dobKid'), member('noDob'), member('turning18')],
  profiles: [
    profile('ada', 'Ada Adult', '1985-01-01'), profile('ben', 'Ben Adult', '1990-05-05'), profile('coach', 'Coach Adult', '1980-02-02'),
    profile('markedKid', 'Marked Junior', '2012-06-01'), profile('dobKid', 'Dob Junior', '2012-07-01'), profile('noDob', 'No Dob', null), profile('turning18', 'Just Eighteen', eighteenToday()),
  ],
  dbs_checks: [], community_blocks: [], child_profiles: [], guardian_consents: [],
  community_passes: [],
  community_connections: [
    { id: 'ab', requester_id: 'ada', addressee_id: 'ben', status: 'accepted', created_at: '2026-01-01' },
    { id: 'ak', requester_id: 'ada', addressee_id: 'markedKid', status: 'accepted', created_at: '2026-01-01' },
    { id: 'kd', requester_id: 'markedKid', addressee_id: 'dobKid', status: 'accepted', created_at: '2026-01-01' },
    { id: 'kn', requester_id: 'noDob', addressee_id: 'ada', status: 'accepted', created_at: '2026-01-01' },
  ],
  community_posts: [], community_comments: [], community_post_likes: [], community_messages: [], community_profiles: [], community_follows: [],
  community_notifications: [
    { id: 'n-ada', user_id: 'ada', kind: 'message', title: 'for Ada', body: null, data: {}, read_at: null, created_at: '2026-01-01' },
    { id: 'n-kid', user_id: 'markedKid', kind: 'message', title: 'for the junior', body: null, data: {}, read_at: null, created_at: '2026-01-01' },
  ],
  community_sessions: [
    { id: 'ada-nets', host_id: 'ada', club_id: 'c1', kind: 'nets', age_band: 'adult', title: 'Adult nets', note: null, place: 'Example Ground', starts_at: soon(), capacity: 10, status: 'open', responsible_adult_id: null },
    { id: 'kid-nets', host_id: 'markedKid', club_id: 'c1', kind: 'nets', age_band: 'junior', title: 'Own nets', note: null, place: 'Example Ground', starts_at: soon(), capacity: 10, status: 'open', responsible_adult_id: null },
  ],
  community_session_signups: [],
  community_shortages: [
    { id: 'ada-game', club_id: 'c1', posted_by: 'ada', play_at: soon(), format: 'league', need: 2, place: 'Example Ground', note: null, status: 'open' },
    { id: 'kid-game', club_id: 'c1', posted_by: 'markedKid', play_at: soon(), format: 'league', need: 2, place: 'Example Ground', note: null, status: 'open' },
  ],
  community_shortage_replies: [],
});

const wrote = (t: string, op: string) => memdb.writes.filter((w) => w.table === t && w.op === op);
const req = (user: string, method: 'GET' | 'POST' = 'GET', body?: unknown, url = 'http://localhost/api/community/x?scope=club') => new NextRequest(url, {
  method, headers: { 'x-test-user': user, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}),
});

beforeEach(() => {
  process.env.COMMUNITY_ENABLED = 'true';
  delete process.env.COMMUNITY_JUNIORS_ENABLED;
  // Both of these are "on" to prove they do nothing while juniors are off
  process.env.COMMUNITY_JUNIOR_DMS = 'true'; process.env.COMMUNITY_CROSSBAND_ENABLED = 'true';
  world();
});
afterAll(() => { for (const k of ['COMMUNITY_ENABLED', 'COMMUNITY_JUNIORS_ENABLED', 'COMMUNITY_JUNIOR_DMS', 'COMMUNITY_CROSSBAND_ENABLED']) delete process.env[k]; });

describe('the switches', () => {
  it('has Community open and juniors closed, and the junior DM and cross-band flags are ineffective', () => {
    expect(communityOpen()).toBe(true);
    expect(juniorsOpen()).toBe(false);
    expect(juniorMessagingOpen()).toBe(false);
    expect(crossBandOpen()).toBe(false);
  });
});

describe('an adult can use the Community', () => {
  it('feed, posts, nearby, connections, messages, nets and games all work', async () => {
    expect((await getFeed('ada', 'club')).success).toBe(true);
    expect((await createPost('ada', 'Anyone for a game on Saturday?')).success).toBe(true);
    expect((await getNearby('ada', 'club', null)).success).toBe(true);
    expect((await getConnections('ada')).success).toBe(true);
    expect((await sendMessage('ada', 'ab', 'See you Saturday')).success).toBe(true);
    expect((await getMessages('ben', 'ab')).success).toBe(true);
    expect((await listSessions('ben', 'club', null)).success).toBe(true);
    expect((await joinSession('ben', 'ada-nets', true)).success).toBe(true);
    expect((await cancelSession('ada', 'ada-nets')).success).toBe(true);
    expect((await listShortages('ben', 'club')).success).toBe(true);
    expect((await replyToShortage('ben', 'ada-game', true)).success).toBe(true);
    expect((await closeShortage('ada', 'ada-game', 'filled')).success).toBe(true);
    expect((await getNotifications(admin(), 'ada')).items.map((n) => n.id)).toEqual(['n-ada']);
  });
  it('a person who is exactly 18 today is an adult', async () => {
    expect(await holdFor(admin(), 'turning18')).toBeNull();
    expect((await getFeed('turning18', 'club')).success).toBe(true);
  });
  it('through the API: feed, nearby, connections, games, sessions and notifications return 200', async () => {
    for (const handler of [feedGET, connectionsGET, shortagesGET, sessionsGET]) expect((await handler(req('ada'))).status).toBe(200);
    expect((await nearbyGET(req('ada'))).status).toBe(200);
    expect((await notificationsGET(req('ada'))).status).toBe(200);
    expect((await notificationsPOST(req('ada', 'POST', {}))).status).toBe(200);
    expect(wrote('community_notifications', 'update')).toHaveLength(1);
  });
});

describe.each([['marked as a junior by their club', 'markedKid'], ['under 18 by date of birth only', 'dobKid']])('a junior %s is refused everywhere', (_label, kid) => {
  it('service calls: feed, post, nearby, connections, messages, nets, games, notifications', async () => {
    expect(await holdFor(admin(), kid)).toBe(JUNIORS_OFF);
    const calls = [
      await getFeed(kid, 'club'), await createPost(kid, 'hello'), await getNearby(kid, 'club', null), await getConnections(kid),
      await listSessions(kid, 'club', null), await joinSession(kid, 'ada-nets', true), await cancelSession(kid, 'kid-nets'),
      await listShortages(kid, 'club'), await replyToShortage(kid, 'ada-game', true), await closeShortage(kid, 'kid-game', 'cancelled'),
      await postShortage(kid, { clubId: 'c1', playAt: soon(), format: 'league', need: 2, place: 'Example Ground', note: '' }),
      await createSession(kid, { clubId: 'c1', kind: 'nets', title: 'Nets', note: '', place: 'Example Ground', startsAt: soon(), capacity: 5, band: 'adult' } as never),
    ];
    for (const r of calls) expect(r).toEqual({ success: false, error: JUNIORS_OFF });
    expect(wrote('community_sessions', 'update')).toHaveLength(0);
    expect(wrote('community_shortages', 'update')).toHaveLength(0);
    expect(wrote('community_posts', 'insert')).toHaveLength(0);
  });
  it('messages: neither reading nor sending works, with the junior DM flag on', async () => {
    expect(await getMessages(kid, 'kd')).toEqual({ success: false, error: JUNIOR_DMS_OFF });
    expect(await sendMessage(kid, 'kd', 'hi')).toEqual({ success: false, error: JUNIOR_DMS_OFF });
    expect(wrote('community_messages', 'insert')).toHaveLength(0);
  });
  it('notifications return nothing and cannot be marked read', async () => {
    expect(await getNotifications(admin(), kid)).toEqual({ items: [], unread: 0 });
    await markRead(admin(), kid);
    expect(wrote('community_notifications', 'update')).toHaveLength(0);
  });
  it('API routes answer 403 or 404: notifications, nearby, messages, feed, connections, games, sessions, approvals', async () => {
    const results = [
      await notificationsGET(req(kid)), await notificationsPOST(req(kid, 'POST', {})), await nearbyGET(req(kid)), await feedGET(req(kid)),
      await connectionsGET(req(kid)), await shortagesGET(req(kid)), await sessionsGET(req(kid)), await approvalsGET(req(kid)),
      await messagesGET(req(kid), { params: Promise.resolve({ id: 'kd' }) }), await messagesPOST(req(kid, 'POST', { body: 'hi' }), { params: Promise.resolve({ id: 'kd' }) }),
    ];
    for (const r of results) expect(r.status).toBeGreaterThanOrEqual(400);
    expect(wrote('community_messages', 'insert')).toHaveLength(0);
    expect(wrote('community_notifications', 'update')).toHaveLength(0);
  });
  it('adult-to-junior contact stays closed even with the cross-band flag on', async () => {
    expect((await requestJunior('coach', kid, 'Fancy a net?')).success).toBe(false);
  });
});

describe('adults cannot see juniors', () => {
  it('nearby, people, connections and sessions leave juniors out', async () => {
    const nearby = await getNearby('ada', 'club', null);
    expect(nearby.success && nearby.data.people.map((p) => p.id).sort()).toEqual(['coach', 'turning18']);
    const who = await people(admin(), ['markedKid', 'dobKid', 'ben']);
    expect(who.get('markedKid')?.cleared).toBe(false);
    expect(who.get('dobKid')?.cleared).toBe(false);
    expect(who.get('ben')?.cleared).toBe(true);
    const connections = await getConnections('ada');
    expect(connections.success && connections.data.map((c) => c.id)).toEqual(expect.not.arrayContaining(['ak']));
    const games = await listShortages('ben', 'club');
    expect(games.success && games.data.shortages.map((s) => s.id)).toEqual(['ada-game']);
  });
  it('an adult cannot message a junior, join their session, or reply to their game', async () => {
    expect(await sendMessage('ada', 'ak', 'hello')).toEqual({ success: false, error: JUNIOR_DMS_OFF });
    expect((await joinSession('ada', 'kid-nets', true)).success).toBe(false);
    expect((await replyToShortage('ada', 'kid-game', true)).success).toBe(false);
    expect(wrote('community_messages', 'insert')).toHaveLength(0);
  });
});

describe('no date of birth', () => {
  it('lets a club-marked adult in, and shows them to other adults', async () => {
    expect(await holdFor(admin(), 'noDob')).toBeNull();
    const calls = [
      await getFeed('noDob', 'club'), await getNearby('noDob', 'club', null), await getConnections('noDob'), await listSessions('noDob', 'club', null),
      await listShortages('noDob', 'club'),
    ];
    for (const r of calls) expect(r.success).toBe(true);
    expect((await sendMessage('noDob', 'kn', 'hi')).success).toBe(true);
    expect((await notificationsGET(req('noDob'))).status).toBe(200);
    const who = await people(admin(), ['noDob']);
    expect(who.get('noDob')).toMatchObject({ junior: false, cleared: true, hold: null });
    const nearby = await getNearby('ben', 'club', null);
    expect(nearby.success && nearby.data.people.map((p) => p.id)).toContain('noDob');
  });
  it('still shuts out someone with no membership until a date is added', async () => {
    memdb.tables.profiles.push(profile('stranger', 'No Club', null));
    expect(await holdFor(admin(), 'stranger')).toBe(HOLD_NEEDS_DOB);
    const calls = [
      await getFeed('stranger', 'club'), await getNearby('stranger', 'club', null), await getConnections('stranger'), await listSessions('stranger', 'club', null),
      await cancelSession('stranger', 'ada-nets'), await listShortages('stranger', 'club'), await closeShortage('stranger', 'ada-game', 'cancelled'),
    ];
    for (const r of calls) expect(r).toEqual({ success: false, error: HOLD_NEEDS_DOB });
    expect(await getNotifications(admin(), 'stranger')).toEqual({ items: [], unread: 0 });
    expect((await notificationsGET(req('stranger'))).status).toBe(403);
    const nearby = await getNearby('ada', 'club', null);
    expect(nearby.success && nearby.data.people.map((p) => p.id)).not.toContain('stranger');
    expect((await people(admin(), ['stranger'])).get('stranger')).toMatchObject({ cleared: false, hold: HOLD_NEEDS_DOB, junior: false });
  });
});

describe('reporting and blocking stay available to a held person', () => {
  it('a junior can still report and block, as COMMUNITY.md says', async () => {
    expect((await block('markedKid', 'ben')).success).toBe(true);
    expect((await report('markedKid', { kind: 'profile', targetId: 'ben', reason: 'Spam' })).success).toBe(true);
  });
});

describe('turning juniors on is the only thing that changes this', () => {
  it('opens the junior once COMMUNITY_JUNIORS_ENABLED is exactly "true"', async () => {
    memdb.tables.child_profiles = [{ linked_user_id: 'markedKid', parent_child_links: [{ parent_id: 'mum', verified_at: '2026-01-01' }] }];
    process.env.COMMUNITY_JUNIORS_ENABLED = 'true';
    expect(await holdFor(admin(), 'markedKid')).toBeNull();
    expect((await notificationsGET(req('markedKid'))).status).toBe(200);
    delete process.env.COMMUNITY_JUNIORS_ENABLED;
    expect((await notificationsGET(req('markedKid'))).status).toBe(403);
  });
});
