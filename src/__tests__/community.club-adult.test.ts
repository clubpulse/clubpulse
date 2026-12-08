// A club that has marked every active membership adult is an adult in the Community even with no date of birth.
// That is the same membership rule as the account lock. No membership still needs a date of birth.
// A club junior, and a date of birth under 18, stay on the junior path. Junior switches stay off unless a case turns one on.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/community/moderation', () => ({ checkContent: async () => ({ status: 'live' }) }));
jest.mock('@/lib/scores/context', () => ({ awardScores: async () => ({ ok: true }) }));

import { getFeed, getViewer, JUNIORS_OFF, people } from '@/lib/community/service';
import { HOLD_NEEDS_DOB, HOLD_PENDING_PARENT } from '@/lib/community/age';
import { createAdminClient } from '@/lib/supabase/admin';

const admin = () => createAdminClient() as never;
const member = (user_id: string, over: Record<string, unknown> = {}) => ({ user_id, club_id: 'c1', role: 'player', is_junior: false, is_active: true, joined_at: '2024-01-01', ...over });
const profile = (id: string, dob: string | null) => ({ id, full_name: id, display_name: null, date_of_birth: dob });

beforeEach(() => {
  process.env.COMMUNITY_ENABLED = 'true';
  delete process.env.COMMUNITY_JUNIORS_ENABLED;
  delete process.env.COMMUNITY_JUNIOR_DMS;
  delete process.env.COMMUNITY_CROSSBAND_ENABLED;
  memdb.reset({
    clubs: [{ id: 'c1', name: 'Example CC', county: null, league: null, ground_lat: null, ground_lng: null }, { id: 'c2', name: 'Second CC', county: null, league: null, ground_lat: null, ground_lng: null }],
    club_members: [
      member('markedAdult'),
      member('markedAdult', { club_id: 'c2' }),
      member('markedJunior', { is_junior: true }),
      member('dobJunior'),
      member('mixed'),
      member('mixed', { club_id: 'c2', is_junior: true }),
      member('inactiveOnly', { is_active: false }),
    ],
    profiles: [
      profile('markedAdult', null),
      profile('stranger', null),
      profile('markedJunior', null),
      profile('dobJunior', '2012-06-01'),
      profile('mixed', null),
      profile('inactiveOnly', null),
    ],
    child_profiles: [],
    guardian_consents: [],
    community_blocks: [],
    community_posts: [],
    community_comments: [],
    community_post_likes: [],
    community_connections: [],
  });
});
afterAll(() => {
  for (const k of ['COMMUNITY_ENABLED', 'COMMUNITY_JUNIORS_ENABLED', 'COMMUNITY_JUNIOR_DMS', 'COMMUNITY_CROSSBAND_ENABLED']) delete process.env[k];
});

describe('club-marked adult with no date of birth', () => {
  it('is an adult in the Community, including to other people', async () => {
    expect(await getViewer(admin(), 'markedAdult')).toMatchObject({ junior: false, status: 'adult', hold: null, clubIds: ['c1', 'c2'] });
    expect((await getFeed('markedAdult', 'club')).success).toBe(true);
    expect((await people(admin(), ['markedAdult'])).get('markedAdult')).toMatchObject({ junior: false, cleared: true, hold: null });
  });
});

describe('no membership and no date of birth', () => {
  it('is still asked for a date of birth', async () => {
    expect(await getViewer(admin(), 'stranger')).toMatchObject({ junior: false, status: 'needs_dob', hold: HOLD_NEEDS_DOB, clubIds: [] });
    expect(await getFeed('stranger', 'club')).toEqual({ success: false, error: HOLD_NEEDS_DOB });
    expect((await people(admin(), ['stranger'])).get('stranger')).toMatchObject({ cleared: false, hold: HOLD_NEEDS_DOB });
  });
  it('stays closed when the only adult mark is on an inactive membership, or the marks are mixed', async () => {
    expect(await getViewer(admin(), 'inactiveOnly')).toMatchObject({ status: 'needs_dob', hold: HOLD_NEEDS_DOB, junior: false });
    expect(await getViewer(admin(), 'mixed')).toMatchObject({ status: 'needs_dob', hold: HOLD_NEEDS_DOB, junior: false });
  });
});

describe('club-marked junior is unchanged', () => {
  it('stays shut out while juniors are off, with or without a date of birth', async () => {
    expect(await getViewer(admin(), 'markedJunior')).toMatchObject({ junior: true, hold: JUNIORS_OFF, clubIds: [], status: 'pending_parent' });
    expect(await getFeed('markedJunior', 'club')).toEqual({ success: false, error: JUNIORS_OFF });
    expect((await people(admin(), ['markedJunior'])).get('markedJunior')).toMatchObject({ junior: true, cleared: false, hold: JUNIORS_OFF });
  });
  it('keeps the parent hold once juniors are on, and opens only with a verified parent', async () => {
    process.env.COMMUNITY_JUNIORS_ENABLED = 'true';
    expect(await getViewer(admin(), 'markedJunior')).toMatchObject({ junior: true, status: 'pending_parent', hold: HOLD_PENDING_PARENT, clubIds: [] });
    memdb.tables.child_profiles = [{ linked_user_id: 'markedJunior', parent_child_links: [{ parent_id: 'mum', verified_at: '2026-01-01' }] }];
    expect(await getViewer(admin(), 'markedJunior')).toMatchObject({ junior: true, status: 'junior', hold: null, clubIds: ['c1'] });
    delete process.env.COMMUNITY_JUNIORS_ENABLED;
  });
  it('still treats a date of birth under 18 as junior when the club mark says adult', async () => {
    expect(await getViewer(admin(), 'dobJunior')).toMatchObject({ junior: true, hold: JUNIORS_OFF, clubIds: [], status: 'pending_parent' });
    expect((await people(admin(), ['dobJunior'])).get('dobJunior')).toMatchObject({ junior: true, cleared: false, hold: JUNIORS_OFF });
  });
});
