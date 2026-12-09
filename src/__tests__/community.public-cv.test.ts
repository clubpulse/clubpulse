// A public Cricket CV link must never show a junior or someone whose age is not known, and every word saved through the
// Cricket CV editor goes through the same two-step check as the Player Card. Club names here are made up.
import fs from 'node:fs';
import path from 'node:path';
import { memdb, client, isKnownAdult } from './helpers/memdb';

const checkContent = jest.fn<Promise<{ status: 'live' } | { status: 'held'; tell: string; held: boolean }>, unknown[]>(async () => ({ status: 'live' }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: (...a: unknown[]) => checkContent(...a) }));
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    ...client(),
    rpc: async (fn: string, args?: { p_user?: string }) => (fn === 'is_known_adult' ? { data: isKnownAdult(args?.p_user), error: null } : { data: 'a-slug', error: null }),
  }),
}));
let me = 'ada';
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: me }) }));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ ...client(), rpc: async () => ({ data: 'a-slug', error: null }) }) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));

import { getPublicCV, togglePublic, upsertCVProfile, addSeasonStats, deleteSeasonStats } from '@/lib/actions/cricket-cv';

const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, dob: string | null) => ({ id, full_name: id, display_name: null, date_of_birth: dob, push_token: null });
const cv = (user_id: string, slug: string) => ({ id: `cv-${user_id}`, user_id, share_slug: slug, is_public: true, show_badges: false, show_qualifications: false, show_scores_balance: false, updated_at: '2026-01-01' });

beforeEach(() => {
  me = 'ada'; checkContent.mockClear(); checkContent.mockImplementation(async () => ({ status: 'live' as const }));
  memdb.reset({
    clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }],
    club_members: [member('ada'), member('kid', { is_junior: true }), member('dobKid'), member('noDob')],
    profiles: [profile('ada', '1985-01-01'), profile('kid', '2012-06-01'), profile('dobKid', '2012-07-01'), profile('noDob', null)],
    dbs_checks: [], community_blocks: [], child_profiles: [], guardian_consents: [], community_connections: [], community_profiles: [],
    cricket_cv_profiles: [cv('ada', 'ada-cv'), cv('kid', 'kid-cv'), cv('dobKid', 'dobkid-cv'), cv('noDob', 'nodob-cv')],
    cv_season_stats: [{ user_id: 'kid', season: 2026, club_name: 'Hilltop CC', matches_played: 3, runs_scored: 40, wickets_taken: 2, catches: 0, stumpings: 0 }],
  });
});

describe('getPublicCV', () => {
  it('shows an adult with a date of birth', async () => {
    const r = await getPublicCV('ada-cv');
    expect(r.success).toBe(true);
  });
  it.each([['kid-cv', 'club-marked junior'], ['dobkid-cv', 'under 18 by date of birth only'], ['nodob-cv', 'age not known']])('does not show %s (%s), even though the CV is marked public', async (slug) => {
    expect(await getPublicCV(slug)).toEqual({ success: false, error: 'not_found' });
  });
  it('never returns a junior\'s season stats or club names', async () => {
    const r = await getPublicCV('kid-cv');
    expect(JSON.stringify(r)).not.toContain('Hilltop CC');
  });
});

describe('togglePublic', () => {
  it.each(['kid', 'dobKid', 'noDob'])('will not switch a public link on for %s', async (who) => {
    me = who;
    const r = await togglePublic(true);
    expect(r.success).toBe(false);
    expect(memdb.writes.filter((w) => w.table === 'cricket_cv_profiles')).toHaveLength(0);
  });
  it('lets an adult switch it on, and anyone switch it off', async () => {
    expect((await togglePublic(true)).success).toBe(true);
    me = 'kid';
    expect((await togglePublic(false)).success).toBe(true);
  });
  it('does not say the link is on when the database leaves it private', async () => {
    memdb.nextWrite = { data: { user_id: 'ada', is_public: false, share_slug: 'ada-cv' }, error: null };
    const r = await togglePublic(true);
    expect(r).toEqual({ success: false, error: 'A public Cricket CV link is for adults only. Your Player Card is still shared inside the Community.' });
  });
  it('will not switch a public link on when any membership is junior, even an inactive one', async () => {
    memdb.tables.profiles.push({ id: 'mix', full_name: 'mix', display_name: null, date_of_birth: '1990-01-01', push_token: null });
    memdb.tables.club_members.push(member('mix', { is_junior: true }), member('mix', { club_id: 'c2', is_junior: false }), member('ada', { club_id: 'c2', is_junior: true, is_active: false }));
    me = 'mix';
    expect((await togglePublic(true)).success).toBe(false);
    me = 'ada';
    expect((await togglePublic(true)).success).toBe(false);
    expect(memdb.writes.filter((w) => w.table === 'cricket_cv_profiles')).toHaveLength(0);
  });
});

describe('words saved through the Cricket CV are checked', () => {
  it('holds a held tagline: nothing is saved and nothing reaches the card', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held' as const, tell: 'Not allowed.', held: false }));
    const r = await upsertCVProfile({ tagline: 'Call me on 07000 000000' });
    expect(r).toEqual({ success: false, error: 'Not allowed.' });
    expect(memdb.writes).toHaveLength(0);
  });
  it('checks every text field that can be public', async () => {
    await upsertCVProfile({ display_name: 'Ada A', tagline: 'Opening bat', personal_statement: 'About me', highest_level: 'League', clubs_played_for: 'Hilltop CC' });
    const text = String(checkContent.mock.calls[0][0]);
    for (const w of ['Ada A', 'Opening bat', 'About me', 'League', 'Hilltop CC']) expect(text).toContain(w);
  });
  it('cannot be used to flip the public switch around the age check', async () => {
    me = 'kid';
    await upsertCVProfile({ is_public: true, tagline: 'x' } as never);
    const row = memdb.writes.find((w) => w.table === 'cricket_cv_profiles')!.row as Record<string, unknown>;
    expect(row).not.toHaveProperty('is_public');
  });
  it('writes only the fields it accepts, and the owner comes from the session, not the input', async () => {
    await upsertCVProfile({ tagline: 'Opening bat', user_id: 'someone-else', id: 'row-of-someone-else', share_slug: 'taken-slug', is_public: true, updated_at: 'x', batting_style: 'sideways', show_badges: true } as never);
    const row = memdb.writes.find((w) => w.table === 'cricket_cv_profiles')!.row as Record<string, unknown>;
    expect(row.user_id).toBe('ada');
    for (const k of ['id', 'share_slug', 'is_public']) expect(row).not.toHaveProperty(k);
    expect(row.batting_style).toBeNull(); // not a real style
    expect(row).toMatchObject({ tagline: 'Opening bat', show_badges: true });
  });
  it('adds a season for the signed-in user only, with clean numbers', async () => {
    await addSeasonStats({ user_id: 'someone-else', season: 2026, club_name: 'Riverside CC', matches_played: 4, runs_scored: -5, wickets_taken: 2, catches: 0, stumpings: 0 } as never);
    const row = memdb.writes.find((w) => w.table === 'cv_season_stats')!.row as Record<string, unknown>;
    expect(row).toMatchObject({ user_id: 'ada', season: 2026, club_name: 'Riverside CC', matches_played: 4, runs_scored: 0, wickets_taken: 2 });
  });
  it('refuses a season with no club or a silly year', async () => {
    expect((await addSeasonStats({ season: 1200, club_name: 'x', matches_played: 0, runs_scored: 0, wickets_taken: 0, catches: 0, stumpings: 0 })).success).toBe(false);
    expect((await addSeasonStats({ season: 2026, club_name: '  ', matches_played: 0, runs_scored: 0, wickets_taken: 0, catches: 0, stumpings: 0 })).success).toBe(false);
    expect(memdb.writes.filter((w) => w.table === 'cv_season_stats')).toHaveLength(0);
  });
  it('writes the CV tables with the service role, never the signed-in client', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/lib/actions/cricket-cv.ts'), 'utf8');
    for (const fn of ['upsertCVProfile', 'togglePublic', 'addSeasonStats', 'deleteSeasonStats']) {
      const body = src.slice(src.indexOf(`export async function ${fn}`)).split('\nexport async function')[0];
      expect(body).toContain('createAdminClient()');
      expect(body).not.toContain('createClient()');
    }
  });
  it('checks a season\'s club name and best bowling, and refreshes Career Innings after adding or deleting', async () => {
    await addSeasonStats({ season: 2026, club_name: 'Riverside CC', matches_played: 1, runs_scored: 1, wickets_taken: 0, catches: 0, stumpings: 0, best_bowling: '1/10' });
    expect(String(checkContent.mock.calls[0][0])).toContain('Riverside CC');
    expect(memdb.writes.some((w) => w.table === 'community_profiles')).toBe(true);
    memdb.writes.length = 0;
    await deleteSeasonStats('s1');
    expect(memdb.writes.some((w) => w.table === 'community_profiles')).toBe(true);
  });
  it('holds a season whose club name is held', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held' as const, tell: 'No.', held: false }));
    const r = await addSeasonStats({ season: 2026, club_name: 'Bad words', matches_played: 1, runs_scored: 1, wickets_taken: 0, catches: 0, stumpings: 0 });
    expect(r).toEqual({ success: false, error: 'The 2026 season was held. No.' });
    expect(memdb.writes).toHaveLength(0);
  });
});
