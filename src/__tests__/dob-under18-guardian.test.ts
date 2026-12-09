// POST /api/account/date-of-birth (and the saveDateOfBirth action) used to need a guardian email only for under 13s,
// so a 13 to 17 year old could add a date and skip onboarding's guardian step. Now anyone it makes under 18 must give a
// guardian email, not their own, in the same request; the same guardian consent email goes out and the lock holds them.
import { makeUser, socialdb } from './helpers/socialdb';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => require('./helpers/socialdb').client() }));
const mockConsent = jest.fn();
jest.mock('@/lib/community/guardian-consent', () => ({ requestGuardianConsent: (...a: unknown[]) => mockConsent(...a) }));
const mockAuth = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => mockAuth(...a) }));
jest.mock('@/lib/auth/server', () => ({ getCurrentUser: async () => ({ id: 'u1', email: 'Teen@Example.com' }) }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));

import { NextRequest } from 'next/server';
import { saveDateOfBirth, saveDateOfBirthFor } from '@/lib/actions/date-of-birth';
import { lockStatus } from '@/lib/account/lock';
import { POST } from '@/app/api/account/date-of-birth/route';

const yearsAgo = (n: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - n); d.setUTCDate(1); return d.toISOString().slice(0, 10); };
const dobOf = () => socialdb.tables.profiles[0].date_of_birth;

beforeEach(() => {
  socialdb.reset({ profiles: [{ id: 'u1', email: 'teen@example.com', date_of_birth: null }] });
  mockConsent.mockReset().mockResolvedValue({ success: true });
  mockAuth.mockReset();
});

describe('a date of birth that makes the person under 18', () => {
  it.each([5, 12, 13, 15, 17])('is refused at %i with no guardian email, with a clear error, and nothing is saved', async (age) => {
    const res = await saveDateOfBirthFor('u1', yearsAgo(age), undefined, 'teen@example.com');
    expect(res).toEqual({ success: false, error: 'Under 18s need a parent or guardian email address.' });
    expect(dobOf()).toBeNull();
    expect(mockConsent).not.toHaveBeenCalled();
  });

  it('is refused for a blank or malformed guardian email', async () => {
    for (const g of ['', '   ', 'nope', 42]) {
      expect((await saveDateOfBirthFor('u1', yearsAgo(15), g, 'teen@example.com')).success).toBe(false);
    }
    expect(dobOf()).toBeNull();
  });

  it('is refused when the guardian email is the person’s own, however it is cased or spaced', async () => {
    const own = await saveDateOfBirthFor('u1', yearsAgo(15), '  TEEN@example.com ', 'teen@example.com');
    expect(own).toEqual({ success: false, error: 'Enter your parent or guardian’s email address, not your own.' });
    // the profile email counts as well as the sign-in email
    expect((await saveDateOfBirthFor('u1', yearsAgo(15), 'teen@example.com', 'other@example.com')).success).toBe(false);
    expect(dobOf()).toBeNull();
    expect(mockConsent).not.toHaveBeenCalled();
  });

  it('is saved with a guardian email, which gets the same guardian consent email, and the lock then holds the account', async () => {
    const res = await saveDateOfBirthFor('u1', yearsAgo(15), ' Parent@Example.com ', 'teen@example.com');
    expect(res).toEqual({ success: true });
    expect(dobOf()).toBe(yearsAgo(15));
    expect(mockConsent).toHaveBeenCalledWith('u1', 'parent@example.com');
    expect(lockStatus({ clubJunior: false, dob: dobOf() as string, hasVerifiedParent: false, guardianConfirmed: false, latestParentDecision: null }))
      .toMatchObject({ locked: true, reason: 'needs_parent' });
  });

  it('tells the person when the saved date could not be followed by the email', async () => {
    mockConsent.mockResolvedValue({ success: false, error: 'The confirmation email could not be sent. Try again in a moment.' });
    const res = await saveDateOfBirthFor('u1', yearsAgo(15), 'parent@example.com', 'teen@example.com');
    expect(res).toEqual({ success: false, error: 'The confirmation email could not be sent. Try again in a moment.' });
  });

  it('goes through the signed-in action too, using the signed-in email as "own"', async () => {
    expect((await saveDateOfBirth(yearsAgo(15), 'teen@example.com')).success).toBe(false);
    expect((await saveDateOfBirth(yearsAgo(15))).success).toBe(false);
    expect((await saveDateOfBirth(yearsAgo(15), 'parent@example.com')).success).toBe(true);
  });
});

describe('an adult, and the once-only rule', () => {
  it('needs no guardian email and sends none', async () => {
    expect(await saveDateOfBirthFor('u1', yearsAgo(30), undefined, 'teen@example.com')).toEqual({ success: true });
    expect(mockConsent).not.toHaveBeenCalled();
  });
  it('does not overwrite a date already saved', async () => {
    socialdb.tables.profiles[0].date_of_birth = yearsAgo(30);
    expect((await saveDateOfBirthFor('u1', yearsAgo(15), 'parent@example.com', 'teen@example.com')).success).toBe(false);
    expect(dobOf()).toBe(yearsAgo(30));
  });
});

describe('POST /api/account/date-of-birth', () => {
  const post = (body: unknown) => POST(new NextRequest('https://www.shiftup.club/api/account/date-of-birth', { method: 'POST', body: JSON.stringify(body) }));
  const teen = makeUser('u1', [{ provider: 'email', email: 'teen@example.com' }]);

  it('answers 400 with the reason when an under 18 sends no guardian email', async () => {
    mockAuth.mockResolvedValue({ user: teen });
    const res = await post({ dob: yearsAgo(14) });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Under 18s need a parent or guardian email address.' });
    expect(dobOf()).toBeNull();
  });
  it('answers 400 when the guardian email is their own', async () => {
    mockAuth.mockResolvedValue({ user: teen });
    expect((await post({ dob: yearsAgo(14), guardianEmail: 'teen@example.com' })).status).toBe(400);
    expect(dobOf()).toBeNull();
  });
  it('saves and sends the guardian email when one is given', async () => {
    mockAuth.mockResolvedValue({ user: teen });
    expect((await post({ dob: yearsAgo(14), guardianEmail: 'parent@example.com' })).status).toBe(200);
    expect(mockConsent).toHaveBeenCalledWith('u1', 'parent@example.com');
  });
  it('still needs a signed-in user', async () => {
    mockAuth.mockResolvedValue({ user: null });
    expect((await post({ dob: yearsAgo(30) })).status).toBe(401);
  });
});
