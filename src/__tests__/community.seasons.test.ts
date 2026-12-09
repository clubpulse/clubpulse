// Career Innings seasons from the phone: add, change and remove, with the same two-step check as the website. A held word
// saves nothing. Only your own seasons. Club names here are made up.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
const checkContent = jest.fn<Promise<{ status: 'live' } | { status: 'held'; tell: string; held: boolean }>, unknown[]>(async () => ({ status: 'live' }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: (...a: unknown[]) => checkContent(...a) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null }) }));
(global as unknown as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({ ok: true });

import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { parseSeason, saveSeason, deleteSeason, listSeasons } from '@/lib/community/player-card';
import { GET, POST, DELETE } from '@/app/api/community/seasons/route';

const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, dob: string | null) => ({ id, full_name: id, display_name: null, date_of_birth: dob, push_token: null });
const good = { season: 2025, club: 'Riverside CC', matches: 10, runs: 250, wickets: 6, catches: 3, stumpings: 0, highestScore: 71, bestBowling: '3/24' };
const writes = (table: string, op?: string) => memdb.writes.filter((w) => w.table === table && (!op || w.op === op));
const call = (fn: (req: NextRequest) => Promise<Response>, user: string | null, body?: unknown, method = 'POST') => fn(new NextRequest('http://localhost/api/community/seasons', { method, headers: { ...(user ? { 'x-test-user': user } : {}), 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));

beforeEach(() => {
  process.env.COMMUNITY_ENABLED = 'true'; delete process.env.COMMUNITY_JUNIORS_ENABLED;
  checkContent.mockClear(); checkContent.mockImplementation(async () => ({ status: 'live' }));
  memdb.reset({
    clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }],
    club_members: [member('ada'), member('ben'), member('kid', { is_junior: true }), member('noDob')],
    profiles: [profile('ada', '1985-01-01'), profile('ben', '1990-05-05'), profile('kid', '2012-06-01'), profile('noDob', null)],
    dbs_checks: [], community_blocks: [], child_profiles: [], guardian_consents: [], community_connections: [], community_profiles: [], cricket_cv_profiles: [],
    cv_season_stats: [{ id: 's-ada', user_id: 'ada', season: 2024, club_name: 'Hilltop CC', matches_played: 5, runs_scored: 100, wickets_taken: 0, catches: 1, stumpings: 0, highest_score: 40, best_bowling: null }, { id: 's-ben', user_id: 'ben', season: 2024, club_name: 'Hilltop CC', matches_played: 1, runs_scored: 1, wickets_taken: 0, catches: 0, stumpings: 0 }],
  });
});
afterAll(() => { delete process.env.COMMUNITY_ENABLED; });

describe('parseSeason', () => {
  it('accepts a normal season, with numbers sent as text', () => {
    const r = parseSeason({ ...good, matches: '10', highestScore: '' });
    expect(r.ok && r.value).toMatchObject({ season: 2025, club: 'Riverside CC', matches: 10, highestScore: null, bestBowling: '3/24' });
  });
  it.each([
    [{ ...good, season: 1800 }, 'year'], [{ ...good, season: 'abc' }, 'year'], [{ ...good, club: '  ' }, 'club'], [{ ...good, runs: -1 }, 'whole numbers'],
    [{ ...good, wickets: 1.5 }, 'whole numbers'], [{ ...good, highestScore: 'x' }, 'Highest'], [{ ...good, bestBowling: 'five for' }, 'Best bowling'],
  ])('refuses %j', (input, word) => { const r = parseSeason(input); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toContain(word); });
});

describe('saveSeason', () => {
  it('checks the club name and best bowling, adds the season, and refreshes Career Innings', async () => {
    expect(await saveSeason('ada', good)).toEqual({ success: true, data: { status: 'live', tell: null } });
    const text = String(checkContent.mock.calls[0][0]);
    expect(text).toContain('Riverside CC'); expect(text).toContain('3/24');
    expect(checkContent.mock.calls[0][1]).toMatchObject({ place: 'public', authorJunior: false });
    expect(writes('cv_season_stats', 'insert')[0].row).toMatchObject({ user_id: 'ada', season: 2025, club_name: 'Riverside CC', runs_scored: 250, best_bowling: '3/24' });
    expect(writes('community_profiles')).toHaveLength(1);
  });
  it('saves nothing when the check holds a word', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held', tell: 'Please keep it about cricket.', held: false }));
    expect(await saveSeason('ada', { ...good, club: 'Message me on another app' })).toEqual({ success: true, data: { status: 'held', tell: 'The 2025 season was held. Please keep it about cricket.' } });
    expect(memdb.writes).toHaveLength(0);
  });
  it('changes one of your own seasons', async () => {
    expect(await saveSeason('ada', { ...good, id: 's-ada' })).toMatchObject({ success: true, data: { status: 'live' } });
    expect(writes('cv_season_stats', 'update')).toHaveLength(1);
    expect(writes('cv_season_stats', 'insert')).toHaveLength(0);
  });
  it('will not change, or even confirm the existence of, someone else\'s season', async () => {
    expect(await saveSeason('ada', { ...good, id: 's-ben' })).toEqual({ success: false, error: 'Season not found.' });
    expect(writes('cv_season_stats')).toHaveLength(0);
  });
  it('is closed to people the Community is closed to', async () => {
    for (const who of ['kid', 'noDob']) expect((await saveSeason(who, good)).success).toBe(false);
    expect(memdb.writes).toHaveLength(0);
  });
  it('checks a held word on an edit too, and leaves the old season as it was', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held', tell: 'No.', held: true }));
    await saveSeason('ada', { ...good, id: 's-ada', club: 'Bad words' });
    expect(writes('cv_season_stats')).toHaveLength(0);
  });
});

describe('deleteSeason and listSeasons', () => {
  it('deletes only your own, scoped by owner, and refreshes Career Innings', async () => {
    expect(await deleteSeason('ada', 's-ada')).toEqual({ success: true, data: { deleted: true } });
    expect(writes('cv_season_stats', 'delete')).toHaveLength(1);
    expect(writes('community_profiles')).toHaveLength(1);
    expect(await deleteSeason('ada', undefined)).toEqual({ success: false, error: 'Season not found.' });
  });
  it('lists your seasons with their ids and nobody else\'s', async () => {
    const r = await listSeasons('ada');
    expect(r.success && r.data.map((s) => s.id)).toEqual(['s-ada']);
  });
});

describe('/api/community/seasons', () => {
  it('needs sign-in and an open Community', async () => {
    expect((await call(GET, null, undefined, 'GET')).status).toBe(401);
    process.env.COMMUNITY_ENABLED = 'false';
    expect((await call(POST, 'ada', good)).status).toBe(404);
  });
  it('adds, lists and removes through the API', async () => {
    expect((await call(POST, 'ada', good)).status).toBe(200);
    const list = await call(GET, 'ada', undefined, 'GET');
    expect(list.status).toBe(200);
    expect((await call(DELETE, 'ada', { id: 's-ada' }, 'DELETE')).status).toBe(200);
  });
  it('answers a held word with the reason and a held status, not an error', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held', tell: 'Not allowed.', held: false }));
    const res = await call(POST, 'ada', good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'held', tell: 'The 2025 season was held. Not allowed.' });
  });
  it('refuses a junior', async () => { expect((await call(POST, 'kid', good)).status).toBeGreaterThanOrEqual(400); });
});

describe('the phone screens', () => {
  const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
  it('lets you add and change seasons on your own Player Card, and shows held words', () => {
    expect(read('expo/app/community/profile.tsx')).toContain('SeasonsEditor');
    const ed = read('expo/components/SeasonsEditor.tsx');
    expect(ed).toContain('/api/community/seasons'); expect(ed).toContain('Stopped'); expect(ed).toContain("r.status === 'live'");
  });
  it('uses an animated clapping icon for Applause, still when motion is reduced', () => {
    const icon = read('expo/components/ApplauseIcon.tsx');
    expect(icon).toContain('hand-clap'); expect(icon).toContain('Animated'); expect(icon).toContain('useReducedMotion');
    expect(read('expo/app/community/feed.tsx')).not.toContain('hand-left');
  });
});
