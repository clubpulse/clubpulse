// A Google or Apple account must not get round the under-18 safeguards. Same rules as an email sign-up: a guardian
// email is required, the same guardian confirmation is sent, and the account lock still holds the account until
// a parent says yes. A provider can never mark someone as an adult.
import { makeUser, socialdb } from './helpers/socialdb';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => require('./helpers/socialdb').client() }));
jest.mock('@/lib/xi/client', () => ({ xiCreateUser: jest.fn(async () => null) }));
const mockConsent = jest.fn();
jest.mock('@/lib/community/guardian-consent', () => ({
  requestGuardianConsentFromSignup: jest.fn(async () => undefined),
  requestGuardianConsent: (...a: unknown[]) => mockConsent(...a),
}));
const mockAuth = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => mockAuth(...a) }));

import { NextRequest } from 'next/server';
import { completeSocialOnboarding } from '@/lib/auth/social';
import { lockStatus } from '@/lib/account/lock';
import { POST } from '@/app/api/account/onboarding/route';

const user = () => makeUser('g1', [{ provider: 'apple', email: 'teen@example.com' }]);
const yearsAgo = (n: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - n); d.setUTCDate(1); return d.toISOString().slice(0, 10); };
const lockFor = (dob: string | null, over: { guardianConfirmed?: boolean } = {}) =>
  lockStatus({ clubJunior: false, dob, hasVerifiedParent: false, guardianConfirmed: !!over.guardianConfirmed, latestParentDecision: null });

beforeEach(() => {
  socialdb.reset({
    profiles: [{ id: 'g1', full_name: 'Sam', date_of_birth: null, xi_user_id: null }],
    user_roles: [{ user_id: 'g1', role: 'player', is_primary: true }],
  });
  mockConsent.mockReset().mockResolvedValue({ success: true });
  mockAuth.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('under 18 on a social account', () => {
  it('needs a parent or guardian email, and nothing is saved without it', async () => {
    const res = await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(15) });
    expect(res).toEqual({ success: false, error: 'Under 18s need a parent or guardian email address.' });
    expect(socialdb.tables.profiles[0].date_of_birth).toBeNull();
    expect(mockConsent).not.toHaveBeenCalled();
  });

  it('refuses a malformed guardian email', async () => {
    const res = await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(15), guardianEmail: 'not-an-email' });
    expect(res.success).toBe(false);
  });

  it('will not accept the child’s own email as the guardian', async () => {
    const res = await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(15), guardianEmail: ' Teen@Example.com ' });
    expect(res.success).toBe(false);
    expect(socialdb.tables.profiles[0].date_of_birth).toBeNull();
  });

  it('saves the date, and sends the same guardian confirmation as an email sign-up', async () => {
    const res = await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(15), guardianEmail: 'Parent@Example.com' });
    expect(res).toEqual({ success: true, guardianEmailSent: true });
    expect(mockConsent).toHaveBeenCalledWith('g1', 'parent@example.com');
    expect(socialdb.tables.profiles[0].date_of_birth).toBe(yearsAgo(15));
  });

  it('applies to a 17 year old as well as a child', async () => {
    await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(17), guardianEmail: 'parent@example.com' });
    expect(mockConsent).toHaveBeenCalledTimes(1);
  });

  it('reports a failed email, and still holds the account (the date is saved, the lock stays on)', async () => {
    mockConsent.mockResolvedValue({ success: false, error: 'The confirmation email could not be sent. Try again in a moment.' });
    const res = await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(15), guardianEmail: 'parent@example.com' });
    expect(res).toEqual({ success: true, guardianEmailSent: false });
    expect(lockFor(socialdb.tables.profiles[0].date_of_birth as string)).toMatchObject({ locked: true, reason: 'needs_parent' });
  });

  it('is locked until the guardian confirms, then opens; an adult is never locked', () => {
    expect(lockFor(yearsAgo(15))).toMatchObject({ locked: true, reason: 'needs_parent' });
    expect(lockFor(yearsAgo(15), { guardianConfirmed: true }).locked).toBe(false);
    expect(lockFor(yearsAgo(30)).locked).toBe(false);
  });

  it('is locked with no date of birth at all, so an unfinished social account has no way round', () => {
    expect(lockFor(null)).toMatchObject({ locked: true, reason: 'needs_dob' });
  });
});

describe('an adult social account', () => {
  it('sends no guardian email', async () => {
    await completeSocialOnboarding(user(), { roles: ['player'], dateOfBirth: yearsAgo(30) });
    expect(mockConsent).not.toHaveBeenCalled();
  });
});

describe('POST /api/account/onboarding', () => {
  const post = (body: unknown) => POST(new NextRequest('https://www.shiftup.club/api/account/onboarding', { method: 'POST', body: JSON.stringify(body) }));
  it('needs a signed-in user', async () => {
    mockAuth.mockResolvedValue({ user: null });
    expect((await post({})).status).toBe(401);
  });
  it('returns the guardian email result for an under 18', async () => {
    mockAuth.mockResolvedValue({ user: user() });
    const res = await post({ roles: ['player'], dateOfBirth: yearsAgo(14), guardianEmail: 'parent@example.com' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, guardianEmailSent: true });
  });
  it('answers 400 when an under 18 has no guardian email', async () => {
    mockAuth.mockResolvedValue({ user: user() });
    expect((await post({ roles: ['player'], dateOfBirth: yearsAgo(14) })).status).toBe(400);
  });
});
