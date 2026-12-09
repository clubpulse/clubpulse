// The under-18 account lock: locked until a parent consents, locked again on withdrawal, nothing while the flag is
// off, a missing date of birth locks unless a club has marked the person adult, and the pillar APIs, chat and Scores refuse a locked account.
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: { id: req.headers.get('x-test-user') } }) }));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'nodob' }), getCurrentUser: async () => ({ id: 'nodob' }) }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));

import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import { lockStatus, accountLockFor, isLocked, lockedAction, refuseIfLocked, underEighteenLockEnabled, LOCK_MESSAGES, SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';
import { saveReadiness } from '@/lib/actions/wellness';
import { submitCheckin } from '@/lib/actions/wellbeing';
import { submitLessonAction, createPlanAction } from '@/lib/actions/academy';
import { checkIn } from '@/lib/actions/scores-engine';
import { POST as saveDob } from '@/app/api/account/date-of-birth/route';
import { awardLaunch } from '@/lib/scores/launch';
import { createAdminClient } from '@/lib/supabase/admin';

const years = (n: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - n); d.setUTCDate(d.getUTCDate() - 3); return d.toISOString().slice(0, 10); };
const base = { clubJunior: false, dob: years(30), hasVerifiedParent: false, guardianConfirmed: false, latestParentDecision: null as 'granted' | 'withdrawn' | null };

describe('lockStatus', () => {
  it('does not lock an adult, however it was set up', () => {
    expect(lockStatus(base)).toMatchObject({ locked: false, reason: null, junior: false });
    expect(lockStatus({ ...base, latestParentDecision: 'withdrawn' }).locked).toBe(false);
  });
  it.each([[8], [12], [13], [15], [17]])('locks a %s year old with no parent until one consents', (age) => {
    expect(lockStatus({ ...base, dob: years(age) })).toMatchObject({ locked: true, reason: 'needs_parent', junior: true });
  });
  it('locks a club-marked junior even when the date says adult', () => {
    expect(lockStatus({ ...base, clubJunior: true })).toMatchObject({ locked: true, junior: true });
  });
  it('unlocks on a verified parent, or on the guardian email confirmation', () => {
    expect(lockStatus({ ...base, dob: years(15), hasVerifiedParent: true }).locked).toBe(false);
    expect(lockStatus({ ...base, dob: years(15), guardianConfirmed: true }).locked).toBe(false);
  });
  it('locks again when the parent withdraws, and opens when they grant again', () => {
    expect(lockStatus({ ...base, dob: years(15), hasVerifiedParent: true, latestParentDecision: 'withdrawn' })).toMatchObject({ locked: true, reason: 'consent_withdrawn' });
    expect(lockStatus({ ...base, dob: years(15), hasVerifiedParent: true, latestParentDecision: 'granted' }).locked).toBe(false);
  });
  it('turns 18 today: an adult', () => { expect(lockStatus({ ...base, dob: years(18) }).locked).toBe(false); });
  it('locks a missing date of birth, and leaves a club-marked adult open', () => {
    expect(lockStatus({ ...base, dob: null })).toMatchObject({ locked: true, reason: 'needs_dob', junior: false, message: LOCK_MESSAGES.needs_dob });
    expect(lockStatus({ ...base, dob: null, clubJunior: true })).toMatchObject({ locked: true, reason: 'needs_dob', junior: true });
    expect(lockStatus({ ...base, dob: null, clubAdult: true })).toMatchObject({ locked: false, reason: 'needs_dob', junior: false });
  });
  it('names ShiftUp as the safeguarding organisation, with both founders', () => {
    expect(SHIFTUP_SAFEGUARDING).toEqual({ organisation: 'ShiftUp', lead: 'Ishwar Suresh', deputy: 'Harinarayanan J ("Hari")' });
  });
});

describe('with the flag', () => {
  const world = (extra: Record<string, unknown[]> = {}) => memdb.reset({
    club_members: [{ user_id: 'solo', club_id: 'c1', is_junior: false, is_active: true }],
    profiles: [{ id: 'solo', date_of_birth: years(15) }, { id: 'grown', date_of_birth: years(30) }, { id: 'kid', date_of_birth: years(15) }],
    child_profiles: [], guardian_consents: [], consent_records: [], ...extra,
  });
  afterEach(() => { delete process.env.UNDER_18_LOCK_ENABLED; });

  it('is off unless UNDER_18_LOCK_ENABLED is exactly true, and then does not even query', async () => {
    world(); expect(underEighteenLockEnabled()).toBe(false);
    memdb.tables = null as never;
    try {
      expect(await isLocked('kid')).toBe(false);
      expect(await refuseIfLocked('kid')).toBeNull();
      expect(await lockedAction('kid')).toBeNull();
    } finally {
      world();
    }
  });
  it('locks an independent junior (no club, no parent) and refuses with 403', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect(await isLocked('kid')).toBe(true);
    const res = await refuseIfLocked('kid');
    expect(res?.status).toBe(403);
    expect(await res?.json()).toMatchObject({ locked: true, reason: 'needs_parent' });
    expect(await isLocked('grown')).toBe(false);
  });
  it('unlocks with a verified parent link, and re-locks when consent is withdrawn', async () => {
    world({ child_profiles: [{ id: 'cp1', linked_user_id: 'kid', parent_child_links: [{ parent_id: 'mum', verified_at: '2026-12-01' }] }] });
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect(await isLocked('kid')).toBe(false);
    memdb.tables.consent_records = [{ child_id: 'cp1', consent_type: 'general_participation', action: 'withdrawn', created_at: '2026-12-02T10:00:00Z' }];
    expect((await accountLockFor(createAdminClient() as never, 'kid')).reason).toBe('consent_withdrawn');
    memdb.tables.consent_records.push({ child_id: 'cp1', consent_type: 'general_participation', action: 'granted', created_at: '2026-12-02T11:00:00Z' });
    expect(await isLocked('kid')).toBe(false);
  });
  it('locks when any active membership is junior, and ignores an inactive junior mark', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    memdb.tables.profiles.push({ id: 'mix', date_of_birth: years(30) }, { id: 'old', date_of_birth: years(30) });
    memdb.tables.club_members.push(
      { user_id: 'mix', club_id: 'c1', is_junior: true, is_active: true },
      { user_id: 'mix', club_id: 'c2', is_junior: false, is_active: true },
      { user_id: 'old', club_id: 'c1', is_junior: false, is_active: true },
      { user_id: 'old', club_id: 'c2', is_junior: true, is_active: false },
    );
    expect(await accountLockFor(createAdminClient() as never, 'mix')).toMatchObject({ locked: true, reason: 'needs_parent', junior: true });
    expect(await accountLockFor(createAdminClient() as never, 'old')).toMatchObject({ locked: false, junior: false, reason: null });
  });
  it('locks a missing date of birth, and does not lock someone a club has marked adult', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    memdb.tables.profiles.push({ id: 'nodob', date_of_birth: null });
    expect(await accountLockFor(createAdminClient() as never, 'nodob')).toMatchObject({ locked: true, reason: 'needs_dob' });
    memdb.tables.club_members.push({ user_id: 'nodob', club_id: 'c1', is_junior: false, is_active: true });
    expect(await accountLockFor(createAdminClient() as never, 'nodob')).toMatchObject({ locked: false, reason: 'needs_dob' });
  });
  it('tells server actions the lock reason, including a missing date of birth and withdrawn consent', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    memdb.tables.profiles.push({ id: 'nodob', date_of_birth: null });
    const missing = { success: false, error: LOCK_MESSAGES.needs_dob };
    expect(await saveReadiness({})).toEqual(missing);
    expect(await submitCheckin('c1', 3, 3)).toEqual(missing);
    expect(await checkIn()).toEqual(missing);
    expect(await submitLessonAction('stance', [0, 1, 2])).toEqual({ ok: false, error: LOCK_MESSAGES.needs_dob });
    expect(await createPlanAction({})).toEqual({ ok: false, error: LOCK_MESSAGES.needs_dob });
    expect(await lockedAction('kid')).toEqual({ success: false, error: LOCK_MESSAGES.needs_parent });
    memdb.tables.child_profiles = [{ id: 'cp1', linked_user_id: 'kid', parent_child_links: [{ parent_id: 'mum', verified_at: '2026-12-01' }] }];
    memdb.tables.consent_records = [{ child_id: 'cp1', consent_type: 'general_participation', action: 'withdrawn', created_at: '2026-12-02T10:00:00Z' }];
    expect(await lockedAction('kid')).toEqual({ success: false, error: LOCK_MESSAGES.consent_withdrawn });
    expect(await lockedAction('grown')).toBeNull();
    expect(await lockedAction('nodob')).toEqual(missing);
  });
  it('accepts the emailed guardian confirmation as consent', async () => {
    world({ guardian_consents: [{ user_id: 'kid', confirmed_at: '2026-12-01T09:00:00Z' }] }); process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect(await isLocked('kid')).toBe(false);
  });
  it('stops a locked account earning Scores, and an unlocked adult is not blocked by the lock', async () => {
    world(); process.env.UNDER_18_LOCK_ENABLED = 'true';
    expect(await awardLaunch('kid', 'launch_checkin', 'day:2026-12-02')).toEqual({ ok: false, error: 'account_locked' });
    expect((await awardLaunch('grown', 'launch_checkin', 'day:2026-12-02')).error).not.toBe('account_locked');
  });
});

describe('every pillar, chat and Scores API refuses a locked account', () => {
  const root = path.join(__dirname, '../app/api');
  const routes = ['academy', 'analysis', 'wellness', 'scores', 'ai/companion'].flatMap((d) => {
    const out: string[] = [];
    const walk = (dir: string) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const f = path.join(dir, e.name); if (e.isDirectory()) walk(f); else if (e.name === 'route.ts') out.push(f); });
    walk(path.join(root, d));
    return out;
  });
  it('covers every route in those folders', () => {
    expect(routes.length).toBeGreaterThanOrEqual(23);
    for (const f of routes) expect(fs.readFileSync(f, 'utf8')).toContain('refuseIfLocked');
  });
  it('a real route answers 403 for a locked junior', async () => {
    memdb.reset({ club_members: [], profiles: [{ id: 'kid', date_of_birth: years(15) }], child_profiles: [], guardian_consents: [], consent_records: [] });
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    const { GET } = await import('@/app/api/academy/route');
    const res = await GET(new NextRequest('http://localhost/api/academy', { headers: { 'x-test-user': 'kid' } }));
    expect(res.status).toBe(403);
    delete process.env.UNDER_18_LOCK_ENABLED;
  });
});

describe('the date-of-birth save stays open while locked', () => {
  it('saves a date of birth and is not behind refuseIfLocked', async () => {
    for (const f of ['../app/api/account/date-of-birth/route.ts', '../app/api/account/lock/route.ts', '../app/api/account/guardian-consent/route.ts', '../lib/actions/date-of-birth.ts', '../lib/actions/guardian-consent.ts']) {
      expect(fs.readFileSync(path.join(__dirname, f), 'utf8')).not.toContain('refuseIfLocked');
    }
    memdb.reset({ profiles: [{ id: 'nodob', date_of_birth: null }], club_members: [], child_profiles: [], guardian_consents: [], consent_records: [] });
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    const res = await saveDob(new NextRequest('http://localhost/api/account/date-of-birth', {
      method: 'POST',
      headers: { 'x-test-user': 'nodob', 'content-type': 'application/json' },
      body: JSON.stringify({ dob: '1990-01-01' }),
    }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    delete process.env.UNDER_18_LOCK_ENABLED;
  });
});
