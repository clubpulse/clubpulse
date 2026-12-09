// The Player Card: one profile for the Community and the Cricket CV. Every word on it goes through the two-step check, a
// held word saves nothing, an old client that sends only the Community fields never wipes the cricket fields, and Career
// Innings comes from the Cricket CV seasons. Club names here are made up.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
const checkContent = jest.fn<Promise<{ status: 'live' } | { status: 'held'; tell: string; held: boolean }>, unknown[]>(async () => ({ status: 'live' }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: (...a: unknown[]) => checkContent(...a) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));
(global as unknown as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({ ok: true });

import { parsePlayerCard, toCareerInnings, savePlayerCard, getCardForEditing, getPlayerCard, mirrorCvToCard, refreshCareerInnings, mayShareCvPublicly } from '@/lib/community/player-card';
import { JUNIORS_OFF } from '@/lib/community/service';
import { HOLD_NEEDS_DOB } from '@/lib/community/age';

const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, name: string, dob: string | null) => ({ id, full_name: name, display_name: null, date_of_birth: dob, push_token: null });
const writesTo = (table: string) => memdb.writes.filter((w) => w.table === table);

const world = (extra: Record<string, Record<string, unknown>[]> = {}) => memdb.reset({
  clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }],
  club_members: [member('ada'), member('ben'), member('kid', { is_junior: true }), member('noDob')],
  profiles: [profile('ada', 'Ada Adult', '1985-01-01'), profile('ben', 'Ben Adult', '1990-05-05'), profile('kid', 'Kid Junior', '2012-06-01'), profile('noDob', 'No Dob', null)],
  dbs_checks: [], community_blocks: [], child_profiles: [], guardian_consents: [], community_connections: [], community_follows: [],
  community_profiles: [], cricket_cv_profiles: [], cv_season_stats: [], community_posts: [], community_post_likes: [], community_notifications: [],
  ...extra,
});

beforeEach(() => { world(); checkContent.mockClear(); checkContent.mockImplementation(async () => ({ status: 'live' as const })); });

describe('parsePlayerCard', () => {
  it('drops values it does not recognise and trims long words', () => {
    const c = parsePlayerCard({ headline: ` ${'h'.repeat(120)} `, about: 'a'.repeat(500), lookingFor: ['club', 'nonsense'], standard: 'galaxy', availability: ['weekends', 'never'], primaryRole: 'wizard', battingStyle: 'left_hand', bowlingStyle: 'does_not_bowl', clubsPlayedFor: 'c'.repeat(300), openToClub: 'yes' });
    expect(c.headline).toHaveLength(80);
    expect(c.about).toHaveLength(400);
    expect(c.lookingFor).toEqual(['club']);
    expect(c.standard).toBeNull();
    expect(c.availability).toEqual(['weekends']);
    expect(c.primaryRole).toBeNull();
    expect(c.battingStyle).toBe('left_hand');
    expect(c.bowlingStyle).toBe('does_not_bowl');
    expect(c.clubsPlayedFor).toHaveLength(200);
    expect(c.openToClub).toBe(false); // only a real true counts
  });
});

describe('Career Innings', () => {
  it('lists the newest season first, from the Cricket CV seasons', () => {
    const rows = [
      { season: 2024, club_name: 'Riverside CC', matches_played: 10, runs_scored: 300, wickets_taken: 4, catches: 2, stumpings: 0, highest_score: 88, best_bowling: '2/14' },
      { season: 2026, club_name: 'Hilltop CC', matches_played: null, runs_scored: null, wickets_taken: null, catches: null, stumpings: null, highest_score: null, best_bowling: ' ' },
    ];
    const out = toCareerInnings(rows);
    expect(out.map((s) => s.season)).toEqual([2026, 2024]);
    expect(out[0]).toMatchObject({ club: 'Hilltop CC', matches: 0, runs: 0, highestScore: null, bestBowling: null });
    expect(out[1]).toMatchObject({ club: 'Riverside CC', runs: 300, bestBowling: '2/14' });
  });

  it('is refreshed onto the card from the saved seasons', async () => {
    world({ cv_season_stats: [{ user_id: 'ada', season: 2025, club_name: 'Riverside CC', matches_played: 5, runs_scored: 120, wickets_taken: 1, catches: 0, stumpings: 0, highest_score: 50, best_bowling: null }] });
    await refreshCareerInnings('ada');
    const w = writesTo('community_profiles').at(-1)!.row as Record<string, unknown>;
    expect(w.user_id).toBe('ada');
    expect((w.career_innings as Array<{ club: string }>)[0].club).toBe('Riverside CC');
  });

  it('is not written for someone the Community is closed to', async () => {
    await refreshCareerInnings('noDob');
    expect(writesTo('community_profiles')).toHaveLength(0);
  });
});

describe('savePlayerCard', () => {
  it('checks headline, about and clubs played for, then saves and keeps the Cricket CV in step', async () => {
    world({ cv_season_stats: [{ user_id: 'ada', season: 2025, club_name: 'Riverside CC', matches_played: 5, runs_scored: 1, wickets_taken: 0, catches: 0, stumpings: 0, highest_score: null, best_bowling: '1/20' }] });
    const r = await savePlayerCard('ada', { headline: 'Opening bat', about: 'Sunday cricket', clubsPlayedFor: 'Hilltop CC', primaryRole: 'batsman', battingStyle: 'right_hand', openToClub: true, standard: 'club' });
    expect(r).toEqual({ success: true, data: { status: 'live', tell: null } });
    expect(checkContent).toHaveBeenCalledTimes(1);
    const checked = String(checkContent.mock.calls[0][0]);
    for (const word of ['Opening bat', 'Sunday cricket', 'Hilltop CC']) expect(checked).toContain(word);
    for (const word of ['Riverside CC', '1/20']) expect(checked).not.toContain(word);
    expect(checkContent.mock.calls[0][1]).toMatchObject({ place: 'public', authorJunior: false });
    const card = writesTo('community_profiles')[0].row as Record<string, unknown>;
    expect(card).toMatchObject({ user_id: 'ada', headline: 'Opening bat', about: 'Sunday cricket', open_to_club: true, standard: 'club', primary_role: 'batsman', clubs_played_for: 'Hilltop CC' });
    expect(card.career_innings).toEqual([expect.objectContaining({ club: 'Riverside CC', bestBowling: '1/20' })]);
    const cv = writesTo('cricket_cv_profiles')[0].row as Record<string, unknown>;
    expect(cv).toMatchObject({ user_id: 'ada', tagline: 'Opening bat', personal_statement: 'Sunday cricket', primary_role: 'batsman', batting_style: 'right_hand', clubs_played_for: 'Hilltop CC' });
  });

  it('saves nothing, on the card or the Cricket CV, when the check holds the words', async () => {
    checkContent.mockImplementation(async () => ({ status: 'held' as const, tell: 'Please keep it about cricket.', held: false }));
    const r = await savePlayerCard('ada', { headline: 'Message me on another app', about: '' });
    expect(r).toEqual({ success: true, data: { status: 'held', tell: 'Please keep it about cricket.' } });
    expect(memdb.writes).toHaveLength(0);
  });

  it('saves the card when an existing season would be held on its own', async () => {
    world({ cv_season_stats: [{ user_id: 'ada', season: 2025, club_name: 'Add me on another app', matches_played: 1, runs_scored: 1, wickets_taken: 0, catches: 0, stumpings: 0, highest_score: null, best_bowling: null }] });
    checkContent.mockImplementation(async (text: unknown) => (String(text).includes('another app') ? { status: 'held' as const, tell: 'No.', held: false } : { status: 'live' as const }));
    const r = await savePlayerCard('ada', { headline: 'Fine' });
    expect(r).toEqual({ success: true, data: { status: 'live', tell: null } });
    expect(String(checkContent.mock.calls[0][0])).not.toContain('another app');
    expect(writesTo('community_profiles')).toHaveLength(1);
  });

  it('keeps the saved cricket fields when an older app sends only the Community fields', async () => {
    world({ community_profiles: [{ user_id: 'ada', headline: 'Old', about: null, primary_role: 'bowler', batting_style: 'left_hand', bowling_style: 'left_arm_orthodox', clubs_played_for: 'Hilltop CC', looking_for: [], availability: [], standard: null, open_to_club: false }] });
    await savePlayerCard('ada', { headline: 'New headline', about: 'x', lookingFor: ['club'], openToClub: true, standard: 'league', availability: ['weekends'] });
    expect(writesTo('community_profiles')[0].row).toMatchObject({ headline: 'New headline', primary_role: 'bowler', batting_style: 'left_hand', bowling_style: 'left_arm_orthodox', clubs_played_for: 'Hilltop CC' });
  });

  it('refuses people the Community is closed to, with the same reasons as before', async () => {
    expect(await savePlayerCard('noDob', { headline: 'x' })).toEqual({ success: false, error: HOLD_NEEDS_DOB });
    expect(await savePlayerCard('kid', { headline: 'x' })).toEqual({ success: false, error: JUNIORS_OFF });
    expect(memdb.writes).toHaveLength(0);
  });
});

describe('what the owner starts from', () => {
  it('fills what the card does not have from the Cricket CV, only for the owner', async () => {
    world({ cricket_cv_profiles: [{ user_id: 'ada', tagline: 'CV tagline', personal_statement: 'CV statement', primary_role: 'allrounder', batting_style: 'right_hand', bowling_style: null, clubs_played_for: 'Riverside CC' }] });
    const r = await getCardForEditing('ada');
    expect(r.success && r.data).toMatchObject({ headline: 'CV tagline', about: 'CV statement', primaryRole: 'allrounder', clubsPlayedFor: 'Riverside CC' });
    expect(memdb.writes).toHaveLength(0); // looking is not publishing: nothing reaches the card until it is saved and checked
  });

  it('never shows other people the Cricket CV words, only the saved card', async () => {
    world({ cricket_cv_profiles: [{ user_id: 'ada', tagline: 'Unchecked CV tagline', personal_statement: 'Unchecked', primary_role: 'bowler', clubs_played_for: 'Unchecked CC' }], community_profiles: [{ user_id: 'ada', headline: 'Checked headline', about: 'ok', looking_for: [], availability: [], standard: null, open_to_club: true, primary_role: null, batting_style: null, bowling_style: null, clubs_played_for: null, career_innings: [] }] });
    const r = await getPlayerCard('ben', 'ada');
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.headline).toBe('Checked headline');
      expect(r.data.openToClub).toBe(true);
      expect(r.data.primaryRole).toBeNull();
      expect(r.data.clubsPlayedFor).toBe('');
      expect(JSON.stringify(r.data)).not.toContain('Unchecked');
    }
  });
});

describe('mirrorCvToCard', () => {
  it('copies only the fields the CV editor sent, trimmed to the card sizes', async () => {
    await mirrorCvToCard('ada', { tagline: 'T'.repeat(120), primary_role: 'bowler', display_name: 'Not a card field' });
    const row = writesTo('community_profiles')[0].row as Record<string, unknown>;
    expect((row.headline as string).length).toBe(80);
    expect(row.primary_role).toBe('bowler');
    expect(row).not.toHaveProperty('about');
    expect(row).not.toHaveProperty('display_name');
  });
});

describe('public Cricket CV is for known adults', () => {
  it('allows an adult with a date of birth', async () => { expect(await mayShareCvPublicly('ada')).toBe(true); });
  it('refuses a junior (club-marked or under 18 by date), and anyone whose age is not known', async () => {
    expect(await mayShareCvPublicly('kid')).toBe(false);
    expect(await mayShareCvPublicly('noDob')).toBe(false);
    expect(await mayShareCvPublicly('nobody-at-all')).toBe(false);
  });
  it('refuses any junior mark, including an inactive one or a second adult membership', async () => {
    memdb.tables.profiles.push(profile('mix', 'Mix Person', '1990-01-01'), profile('lapsed', 'Lapsed Mark', '1990-01-01'));
    memdb.tables.club_members.push(
      member('mix', { is_junior: true }),
      member('mix', { club_id: 'c2', is_junior: false }),
      member('lapsed', { is_junior: false }),
      member('lapsed', { club_id: 'c2', is_junior: true, is_active: false }),
    );
    expect(await mayShareCvPublicly('mix')).toBe(false);
    expect(await mayShareCvPublicly('lapsed')).toBe(false);
    expect(await mayShareCvPublicly('ada')).toBe(true);
  });
});

describe('junior exclusion is unchanged', () => {
  it('shows a junior Player Card to no unrelated adult', async () => {
    const r = await getPlayerCard('ben', 'kid');
    expect(r).toEqual({ success: false, error: 'Profile not found.' });
  });
  it('does not even let an adult through while juniors are off', async () => {
    delete process.env.COMMUNITY_JUNIORS_ENABLED;
    expect((await getPlayerCard('kid', 'ada')).success).toBe(false);
  });
});
