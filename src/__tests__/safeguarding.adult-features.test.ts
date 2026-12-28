// Under-18 accounts, with or without parental consent, do not use Wellness or Coach AI. Enforced on the server for
// every API route, server action and page, independent of navigation and of UNDER_18_LOCK_ENABLED.
type Person = { dob: string | null; clubRows: Array<{ is_junior: boolean | null }>; parent: boolean; guardian: boolean; decision: 'granted' | 'withdrawn' | null };
let person: Person;
const state = { signedIn: true, paid: true, dbDown: false };

function chain(result: unknown) {
  const c: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'in', 'not', 'limit', 'order', 'gte', 'upsert', 'delete']) c[m] = () => c;
  c.maybeSingle = async () => ({ data: result && !Array.isArray(result) ? result : Array.isArray(result) ? result[0] ?? null : null });
  c.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: result }).then(res);
  return c;
}
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (t: string) => {
      if (state.dbDown) throw new Error('db down');
      if (t === 'club_members') return chain(person.clubRows);
      if (t === 'profiles') return chain(person.dob ? [{ date_of_birth: person.dob }] : []);
      if (t === 'guardian_consents') return chain(person.guardian ? { confirmed_at: '2026-01-01' } : null);
      if (t === 'child_profiles') return chain(person.decision ? [{ id: 'c1' }] : []);
      if (t === 'consent_records') return chain(person.decision ? [{ action: person.decision, created_at: '2026-02-01' }] : []);
      return chain([]);
    },
  }),
}));
jest.mock('@/lib/community/service', () => ({ parentsOf: async () => (person.parent ? ['p1'] : []) }));
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: async () => ({ supabase: {}, user: state.signedIn ? { id: 'u1', email: 'u1@example.test' } : null }),
}));
const service = {
  readinessToday: jest.fn(async () => ({ success: true, data: null })), readinessTrendFor: jest.fn(async () => ({ success: true, data: [] })),
  saveReadinessFor: jest.fn(async () => ({ success: true, data: null })), recoveryLogFor: jest.fn(async () => ({ success: true, data: [] })),
  saveRecoveryFor: jest.fn(async () => ({ success: true, data: null })), deleteRecoveryFor: jest.fn(async () => ({ success: true, data: null })),
};
jest.mock('@/lib/wellness/service', () => service);
const chat = jest.fn(async () => ({ success: true, data: { reply: 'ok', conversationId: 'c' } }));
jest.mock('@/lib/ai/companion', () => ({ chatWithCompanion: (...a: unknown[]) => chat(...(a as [])) }));
jest.mock('@/lib/mobile/rewards', () => ({ logActivity: async () => undefined }));
jest.mock('@/lib/ai/rate-limit', () => ({ rateLimitResponse: () => null }));
jest.mock('@/lib/billing/access', () => ({ getPaidAccess: async () => ({ allowed: state.paid }) }));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'u1', email: 'u1@example.test' }) }));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => { throw new Error('feature data must not be read for an ineligible person'); } }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));

import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import { adultFeatureDecision } from '@/lib/safeguarding/adult-features';
import { getReadinessTrend, getWellnessToday, saveReadiness, setChecklistTick, getMyRoutine, saveMyRoutine, getRecoveryLog, saveRecovery, deleteRecovery } from '@/lib/actions/wellness';
import * as readiness from '@/app/api/wellness/readiness/route';
import * as recovery from '@/app/api/wellness/recovery/route';
import * as fitness from '@/app/api/wellness/fitness/route';
import * as companion from '@/app/api/ai/companion/route';

const req = (method = 'GET', body?: unknown) =>
  new NextRequest('http://localhost/api/x', { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });

const adult = (): Person => ({ dob: '1990-05-05', clubRows: [{ is_junior: false }], parent: false, guardian: false, decision: null });
const consentedJunior = (): Person => ({ dob: '2012-03-03', clubRows: [{ is_junior: true }], parent: true, guardian: true, decision: 'granted' });
const unconsentedJunior = (): Person => ({ dob: '2012-03-03', clubRows: [{ is_junior: true }], parent: false, guardian: false, decision: null });
const unknownAge = (): Person => ({ dob: null, clubRows: [], parent: false, guardian: false, decision: null });

beforeEach(() => {
  person = adult(); state.signedIn = true; state.paid = true; state.dbDown = false;
  delete process.env.UNDER_18_LOCK_ENABLED;
  Object.values(service).forEach((f) => f.mockClear()); chat.mockClear();
});

describe('feature age rule (pure)', () => {
  const base = { clubJunior: false, dob: '1990-01-01', hasVerifiedParent: false, guardianConfirmed: false, latestParentDecision: null } as const;
  const today = new Date('2026-12-28T12:00:00Z');
  it('refuses a consented junior and an unconsented junior', () => {
    expect(adultFeatureDecision({ ...base, dob: '2012-03-03', clubJunior: true, hasVerifiedParent: true, guardianConfirmed: true, latestParentDecision: 'granted' }, today)).toEqual({ eligible: false, reason: 'under_18' });
    expect(adultFeatureDecision({ ...base, dob: '2012-03-03' }, today)).toEqual({ eligible: false, reason: 'under_18' });
  });
  it('refuses a club-marked junior even with an adult date of birth (one junior mark wins)', () => {
    expect(adultFeatureDecision({ ...base, clubJunior: true }, today)).toEqual({ eligible: false, reason: 'under_18' });
  });
  it('applies the 18th birthday exactly', () => {
    expect(adultFeatureDecision({ ...base, dob: '2008-12-29' }, today).eligible).toBe(false);
    expect(adultFeatureDecision({ ...base, dob: '2008-12-28' }, today).eligible).toBe(true);
  });
  it('treats an unknown date of birth as not eligible, even when every club membership says not-junior', () => {
    // club_members.is_junior defaults to false, so "false" cannot tell "marked adult" from "never marked"
    expect(adultFeatureDecision({ ...base, dob: null }, today)).toEqual({ eligible: false, reason: 'age_unknown' });
    expect(adultFeatureDecision({ ...base, dob: null, clubAdult: true }, today)).toEqual({ eligible: false, reason: 'age_unknown' });
    expect(adultFeatureDecision({ ...base, dob: null, clubJunior: true }, today)).toEqual({ eligible: false, reason: 'under_18' });
  });
  it('permits an adult', () => { expect(adultFeatureDecision(base, today)).toEqual({ eligible: true }); });
});

describe.each([['consented junior', consentedJunior], ['junior without consent', unconsentedJunior], ['unknown age', unknownAge]])('%s: direct API requests', (_n, make) => {
  beforeEach(() => { person = make(); });
  it.each([['wellness readiness GET', () => readiness.GET(req())], ['readiness POST', () => readiness.POST(req('POST', { sleep: 3, mood: 3, soreness: 3, stress: 3 }))],
    ['recovery GET', () => recovery.GET(req())], ['recovery POST', () => recovery.POST(req('POST', { soreness: 2, activity: 'x' }))], ['recovery DELETE', () => recovery.DELETE(req('DELETE'))],
    ['fitness GET', () => fitness.GET(req())], ['Coach AI POST', () => companion.POST(req('POST', { message: 'hello' }))],
  ])('%s returns 403 and reads or writes nothing', async (_l, call) => {
    const res = await call();
    expect(res.status).toBe(403);
    expect(Object.values(service).every((f) => f.mock.calls.length === 0)).toBe(true);
    expect(chat).not.toHaveBeenCalled();
  });
});

describe('server actions', () => {
  it('refuse every Wellness read and write for a consented junior, before any database access', async () => {
    person = consentedJunior();
    const calls = [getWellnessToday(), getReadinessTrend(), getMyRoutine(), getRecoveryLog(), saveReadiness({}), setChecklistTick('sleep', true), saveMyRoutine([]), saveRecovery({}), deleteRecovery('e1')];
    for (const r of await Promise.all(calls)) expect(r).toMatchObject({ success: false });
  });
  it('refuse a person whose eligibility cannot be checked (fail closed)', async () => {
    person = adult();
    state.dbDown = true;
    await expect(getWellnessToday()).resolves.toMatchObject({ success: false });
  });
});

describe('the age rule does not depend on the account-lock flag', () => {
  it('still refuses a consented junior when UNDER_18_LOCK_ENABLED is off or on', async () => {
    person = consentedJunior();
    expect((await readiness.GET(req())).status).toBe(403);
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    const res = await readiness.GET(req());
    expect(res.status).toBe(403);
    expect((await res.json()).restricted).toBe(true);
  });
  it('keeps the existing account-lock refusal first for a junior without consent when the flag is on', async () => {
    process.env.UNDER_18_LOCK_ENABLED = 'true';
    person = unconsentedJunior();
    const body = await (await companion.POST(req('POST', { message: 'hi' }))).json();
    expect(body).toMatchObject({ locked: true, reason: 'needs_parent' });
  });
});

describe('adults', () => {
  it('may use Wellness and Coach AI when entitled', async () => {
    expect((await readiness.GET(req())).status).toBe(200);
    expect((await recovery.GET(req())).status).toBe(200);
    expect((await companion.POST(req('POST', { message: 'hello' }))).status).toBe(200);
    expect(chat).toHaveBeenCalledTimes(1);
  });
  it('without the paid entitlement stay restricted from Coach AI (402), unchanged', async () => {
    state.paid = false;
    const res = await companion.POST(req('POST', { message: 'hello' }));
    expect(res.status).toBe(402);
    expect(chat).not.toHaveBeenCalled();
  });
  it('who are signed out still get 401', async () => {
    state.signedIn = false;
    expect((await readiness.GET(req())).status).toBe(401);
    expect((await companion.POST(req('POST', { message: 'x' }))).status).toBe(401);
  });
});

describe('direct page access', () => {
  const root = path.join(__dirname, '..', 'app', '(dashboard)');
  const pages = ['wellness/page.tsx', 'wellness/skills/page.tsx', 'wellness/skills/[skillId]/page.tsx', 'wellness/routine/page.tsx', 'wellness/support/page.tsx', 'wellness/fitness/page.tsx', 'wellness/recovery/page.tsx', 'companion/page.tsx'];
  it.each(pages)('%s asks the server rule before it loads any data', (p) => {
    const src = fs.readFileSync(path.join(root, p), 'utf8');
    const gate = src.indexOf('restrictedFeatureScreen(user.id');
    expect(gate).toBeGreaterThan(-1);
    const firstData = Math.min(...['createClient(', 'getReadinessTrend(', 'getWellnessToday(', 'getMyRoutine(', 'getRecoveryLog(', 'from(\''].map((t) => src.indexOf(t)).filter((i) => i > -1), 1e9);
    expect(gate).toBeLessThan(firstData);
  });
  it('covers every Wellness page that exists', () => {
    const found: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'page.tsx' && found.push(path.relative(root, path.join(d, e.name)))));
    walk(path.join(root, 'wellness'));
    expect(found.sort()).toEqual(pages.filter((p) => p.startsWith('wellness')).sort());
  });
});
