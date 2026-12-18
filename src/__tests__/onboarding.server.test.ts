// Setup must not mint a coach, and an unknown age must not count as an adult.
import { NextRequest } from 'next/server';
import { memdb, client, type Row } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null }),
}));

import { completeOnboarding, getOnboardingState, under18ForAccount } from '@/lib/onboarding/server';
import { GET, POST } from '@/app/api/onboarding/route';

const USER = 'u1';

/** A real date that stays this many years old, a couple of days clear of a birthday boundary. */
function yearsAgo(years: number): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  d.setUTCDate(d.getUTCDate() - 2);
  return d.toISOString().slice(0, 10);
}

const ADULT = yearsAgo(30);
const CHILD = yearsAgo(14);

const playerAnswers = {
  role: 'player', battingHand: 'right', battingOrder: 'top', bowlingArm: 'none', keepsWicket: false, units: 'metric',
};

function world(over: { dob?: string | null; ageYears?: number | null; members?: Row[]; roles?: string[]; completed?: string | null } = {}) {
  memdb.reset({
    profiles: [{
      id: USER, full_name: 'Ada',
      date_of_birth: over.dob === undefined ? ADULT : over.dob,
      age_years: over.ageYears ?? null,
      onboarding_completed_at: over.completed === undefined ? null : over.completed,
      preferred_units: 'metric',
    }],
    club_members: over.members ?? [],
    user_roles: (over.roles ?? []).map((role) => ({ user_id: USER, role })),
    netlab_profiles: [],
    community_profiles: [],
  });
}

const mark = (isJunior: boolean, active = true): Row => ({ user_id: USER, is_junior: isJunior, is_active: active });
const writes = (table: string) => memdb.writes.filter((w) => w.table === table);
const rolesWritten = () => writes('user_roles').map((w) => (w.row as { role: string }).role);

const post = (user: string | null, answers: unknown) => POST(new NextRequest('http://localhost/api/onboarding', {
  method: 'POST',
  headers: { ...(user ? { 'x-test-user': user } : {}), 'content-type': 'application/json' },
  body: JSON.stringify({ answers }),
}));

describe('under18ForAccount', () => {
  const adult = { hasProfile: true, dateOfBirth: ADULT, ageYears: null as number | null };

  it('fails closed when the profile or the club marks cannot be read', () => {
    expect(under18ForAccount({ ...adult, hasProfile: false, members: [] })).toEqual({ under18: true, clubJunior: false });
    expect(under18ForAccount({ ...adult, members: null })).toEqual({ under18: true, clubJunior: true });
  });

  it('counts a club junior mark, and an unknown age, as under 18', () => {
    expect(under18ForAccount({ ...adult, members: [mark(true)] }).under18).toBe(true);
    expect(under18ForAccount({ ...adult, members: [mark(true), mark(false)] }).under18).toBe(true);
    expect(under18ForAccount({ hasProfile: true, dateOfBirth: null, ageYears: null, members: [] }).under18).toBe(true);
    expect(under18ForAccount({ hasProfile: true, dateOfBirth: null, ageYears: 16, members: [] }).under18).toBe(true);
  });

  it('treats a known adult, and an unknown age that every club has marked adult, as an adult', () => {
    expect(under18ForAccount({ ...adult, members: [] }).under18).toBe(false);
    expect(under18ForAccount({ ...adult, members: [mark(true, false)] }).under18).toBe(false);
    expect(under18ForAccount({ hasProfile: true, dateOfBirth: null, ageYears: null, members: [mark(false)] }).under18).toBe(false);
    expect(under18ForAccount({ hasProfile: true, dateOfBirth: null, ageYears: 40, members: [] }).under18).toBe(false);
  });
});

describe('completeOnboarding', () => {
  it('gives an adult player the player role and a community profile', async () => {
    world();
    const res = await completeOnboarding(USER, playerAnswers);
    expect(res).toEqual({ ok: true });
    expect(rolesWritten()).toEqual(['player']);
    expect(writes('user_roles')[0].row).toEqual({ user_id: USER, role: 'player', is_primary: true });
    expect(writes('community_profiles')[0].row).toMatchObject({
      user_id: USER, batting_style: 'right_hand', bowling_style: 'does_not_bowl', primary_role: 'batsman',
    });
    expect(writes('netlab_profiles')[0].row).toEqual({ user_id: USER, batting_hand: 'RHB' });
    expect(writes('profiles')[0].row).toMatchObject({ batting_order: 'top', bowling_arm: 'none', preferred_units: 'metric', keeps_wicket: false });
  });

  it('keeps a junior player in setup and out of the community', async () => {
    world({ dob: CHILD });
    expect(await completeOnboarding(USER, playerAnswers)).toEqual({ ok: true });
    expect(rolesWritten()).toEqual(['player']);
    expect(writes('community_profiles')).toHaveLength(0);
    expect(writes('profiles')).toHaveLength(1);
  });

  it('does not grant coach or club official, on the web route or a second time', async () => {
    world();
    const coach = { role: 'coach', units: 'imperial', clubOrAcademy: 'Example Club', battingHand: 'left' };
    expect(await completeOnboarding(USER, coach)).toEqual({ ok: true });
    expect(rolesWritten()).toEqual([]);
    expect(writes('community_profiles')).toHaveLength(0);
    expect(writes('profiles')[0].row).toMatchObject({ preferred_units: 'imperial', club_or_academy: 'Example Club' });
    expect(writes('profiles')[0].row).not.toHaveProperty('batting_order');

    memdb.writes = [];
    world({ roles: ['player'], completed: '2026-12-01T00:00:00Z' });
    expect(await completeOnboarding(USER, { role: 'club_admin', units: 'metric' })).toEqual({ ok: true });
    expect(rolesWritten()).toEqual([]);

    memdb.writes = [];
    const res = await post(USER, coach);
    expect(res.status).toBe(200);
    expect(rolesWritten()).toEqual([]);
    expect((await post(null, coach)).status).toBe(401);
  });

  it('grants parent to a confirmed adult and refuses it for a junior or a club-marked junior', async () => {
    world();
    expect(await completeOnboarding(USER, { role: 'parent', units: 'metric' })).toEqual({ ok: true });
    expect(writes('user_roles')[0].row).toEqual({ user_id: USER, role: 'parent', is_primary: true });
    expect(writes('community_profiles')).toHaveLength(0);

    memdb.writes = [];
    world({ dob: CHILD });
    expect(await completeOnboarding(USER, { role: 'parent' })).toEqual({ ok: true });
    expect(rolesWritten()).toEqual([]);

    memdb.writes = [];
    world({ members: [mark(true)] });
    expect(await completeOnboarding(USER, { role: 'parent', units: 'metric' })).toEqual({ ok: true });
    expect(rolesWritten()).toEqual([]);
    expect(writes('community_profiles')).toHaveLength(0);
  });

  it('does not write a community profile for a club-marked junior who has an adult date of birth', async () => {
    world({ members: [mark(true)] });
    expect(await completeOnboarding(USER, playerAnswers)).toEqual({ ok: true });
    expect(rolesWritten()).toEqual(['player']);
    expect(writes('community_profiles')).toHaveLength(0);
  });

  it('refuses to finish while the date of birth is missing, even when a stored age or a club adult mark says otherwise', async () => {
    world({ dob: null, ageYears: 40 });
    expect(await completeOnboarding(USER, { role: 'coach' })).toMatchObject({ ok: false, status: 400 });
    expect(memdb.writes).toHaveLength(0);

    world({ dob: null, members: [mark(false)] });
    expect(await completeOnboarding(USER, playerAnswers)).toMatchObject({ ok: false, status: 400 });
    expect(writes('user_roles')).toHaveLength(0);
    expect(writes('community_profiles')).toHaveLength(0);

    world({ dob: null, ageYears: 16 });
    const state = await getOnboardingState(USER);
    expect(state.junior).toBe(true);
    expect(state.hasDateOfBirth).toBe(false);
    expect(await completeOnboarding(USER, playerAnswers)).toMatchObject({ ok: false, status: 400 });
  });

  it('reads a timestamp date of birth as that day and does not grant a second copy of a role already held', async () => {
    world({ dob: `${ADULT}T00:00:00.000Z`, roles: ['player'] });
    expect(await completeOnboarding(USER, playerAnswers)).toEqual({ ok: true });
    expect(rolesWritten()).toEqual([]);
    expect(writes('community_profiles')).toHaveLength(1);
    expect((await getOnboardingState(USER)).junior).toBe(false);
  });

  it('returns 404 with no profile and 500 when the save fails, without writing the community', async () => {
    memdb.reset({ profiles: [], club_members: [], user_roles: [], netlab_profiles: [], community_profiles: [] });
    expect(await completeOnboarding(USER, playerAnswers)).toMatchObject({ ok: false, status: 404 });
    expect(memdb.writes).toHaveLength(0);

    world({ roles: ['player'] });
    memdb.nextWrite = { data: null, error: { message: 'no' } };
    expect(await completeOnboarding(USER, playerAnswers)).toMatchObject({ ok: false, status: 500 });
    expect(writes('community_profiles')).toHaveLength(0);
  });
});

describe('getOnboardingState', () => {
  it('treats a missing date of birth as under 18, unless every active club has marked them adult', async () => {
    world({ dob: null });
    expect(await getOnboardingState(USER)).toMatchObject({ junior: true, clubJunior: false, hasDateOfBirth: false });

    world({ dob: null, members: [mark(false), mark(false)] });
    expect(await getOnboardingState(USER)).toMatchObject({ junior: false, clubJunior: false });

    world({ dob: null, members: [mark(true)] });
    expect(await getOnboardingState(USER)).toMatchObject({ junior: true, clubJunior: true });
  });

  it('lets a club junior mark win over an adult date of birth', async () => {
    world({ members: [mark(true)] });
    const state = await getOnboardingState(USER);
    expect(state).toMatchObject({ junior: true, clubJunior: true, hasDateOfBirth: true, fullName: 'Ada' });
    const res = await GET(new NextRequest('http://localhost/api/onboarding', { headers: { 'x-test-user': USER } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ junior: true, clubJunior: true });
  });

  it('shows the saved role when the account already holds exactly one', async () => {
    world({ roles: ['coach'], completed: '2026-12-01T00:00:00Z' });
    const state = await getOnboardingState(USER);
    expect(state.completed).toBe(true);
    expect(state.answers.role).toBe('coach');
    expect(state.junior).toBe(false);
  });
});
