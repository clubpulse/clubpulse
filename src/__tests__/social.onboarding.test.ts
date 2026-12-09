// The onboarding step a new Google or Apple account goes through: roles, a date of birth typed in by the person,
// and the dashboard gate that stops an unfinished social account reaching the app.
import { makeUser, socialdb } from './helpers/socialdb';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => require('./helpers/socialdb').client() }));
jest.mock('@/lib/xi/client', () => ({ xiCreateUser: jest.fn(async () => ({ xi_user_id: 'xi-1' })) }));
jest.mock('@/lib/community/guardian-consent', () => ({
  requestGuardianConsentFromSignup: jest.fn(async () => undefined),
  requestGuardianConsent: jest.fn(async () => ({ success: true })),
  guardianPromptFor: jest.fn(async () => ({ show: false, canResend: false, email: '' })),
}));

const redirect = jest.fn((to: string) => { throw new Error(`REDIRECT:${to}`); });
jest.mock('next/navigation', () => ({ redirect: (to: string) => redirect(to) }));
const mockEnsureProfile = jest.fn();
const mockRequireUser = jest.fn();
jest.mock('@/lib/auth/server', () => ({ requireUser: () => mockRequireUser(), ensureProfile: (u: unknown) => mockEnsureProfile(u) }));
jest.mock('@/components/layout/DashboardShell', () => ({ DashboardShell: () => null }));
jest.mock('@/components/layout/DobPrompt', () => ({ DobPrompt: () => null }));
jest.mock('@/components/layout/GuardianConsentPrompt', () => ({ GuardianConsentPrompt: () => null }));

import { completeSocialOnboarding, needsSocialOnboarding, parseRoles } from '@/lib/auth/social';
import { hasSocialIdentity, isSocialOnly, providerEmailUnverified } from '@/lib/auth/social-identity';
import { requestGuardianConsent } from '@/lib/community/guardian-consent';
import { xiCreateUser } from '@/lib/xi/client';
import DashboardLayout from '@/app/(dashboard)/layout';

const google = (id = 'g1') => makeUser(id, [{ provider: 'google', email: 'ada@example.com' }], { user_metadata: { full_name: 'Ada Lovelace' } });
const adultDob = '1990-04-01';

beforeEach(() => {
  socialdb.reset({
    profiles: [{ id: 'g1', full_name: 'Ada Lovelace', date_of_birth: null, xi_user_id: null }],
    user_roles: [{ user_id: 'g1', role: 'player', is_primary: true }],
  });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('who counts as a social account', () => {
  it('knows Google and Apple only accounts, and not a linked email account', () => {
    expect(isSocialOnly(google())).toBe(true);
    expect(isSocialOnly(makeUser('a', [{ provider: 'apple', email: 'a@x.com' }]))).toBe(true);
    const linked = makeUser('e', [{ provider: 'email', email: 'a@x.com' }, { provider: 'google', email: 'a@x.com' }]);
    expect(isSocialOnly(linked)).toBe(false);
    expect(hasSocialIdentity(linked)).toBe(true);
    expect(isSocialOnly(makeUser('p', [{ provider: 'email', email: 'a@x.com' }]))).toBe(false);
  });
  it('treats an Apple "true" string as verified and anything else as not', () => {
    expect(providerEmailUnverified(makeUser('a', [{ provider: 'apple', email: 'a@x.com', verified: 'true' }]))).toBe(false);
    expect(providerEmailUnverified(makeUser('a', [{ provider: 'apple', email: 'a@x.com', verified: 'false' }]))).toBe(true);
    expect(providerEmailUnverified(makeUser('g', [{ provider: 'google', email: 'a@x.com', verified: false }]))).toBe(true);
  });
});

describe('the onboarding redirect for a new social account', () => {
  it('is needed until a date of birth is saved, and not after', async () => {
    expect(await needsSocialOnboarding('g1')).toBe(true);
    await completeSocialOnboarding(google(), { roles: ['player'], dateOfBirth: adultDob });
    expect(await needsSocialOnboarding('g1')).toBe(false);
  });

  it('sends an unfinished Google account from the dashboard to onboarding', async () => {
    mockRequireUser.mockResolvedValue(google());
    mockEnsureProfile.mockResolvedValue({ needsDob: true });
    await expect(DashboardLayout({ children: null })).rejects.toThrow('REDIRECT:/auth/onboarding');
  });
  it('lets a finished social account, and an email account with no date (which gets the prompt), through', async () => {
    mockRequireUser.mockResolvedValue(google());
    mockEnsureProfile.mockResolvedValue({ needsDob: false });
    await expect(DashboardLayout({ children: null })).resolves.toBeTruthy();
    mockRequireUser.mockResolvedValue(makeUser('p', [{ provider: 'email', email: 'a@x.com' }]));
    mockEnsureProfile.mockResolvedValue({ needsDob: true });
    await expect(DashboardLayout({ children: null })).resolves.toBeTruthy();
  });
});

describe('completeSocialOnboarding', () => {
  it('saves the chosen roles and the typed date of birth for an adult, with no guardian email', async () => {
    const res = await completeSocialOnboarding(google(), { roles: ['coach', 'parent'], dateOfBirth: adultDob });
    expect(res).toEqual({ success: true, guardianEmailSent: true });
    expect(socialdb.tables.profiles[0].date_of_birth).toBe(adultDob);
    const roles = socialdb.tables.user_roles.map((r) => [r.role, r.is_primary]).sort();
    expect(roles).toEqual([['coach', true], ['parent', false]]);
    expect(requestGuardianConsent).not.toHaveBeenCalled();
    expect(xiCreateUser).not.toHaveBeenCalled();
  });

  it('provisions the rewards account for a player, once', async () => {
    await completeSocialOnboarding(google(), { roles: ['player'], dateOfBirth: adultDob });
    expect(xiCreateUser).toHaveBeenCalledTimes(1);
    expect(socialdb.tables.profiles[0].xi_user_id).toBe('xi-1');
  });

  it('writes the date of birth last, so a failure earlier leaves the account to be sent back', async () => {
    await completeSocialOnboarding(google(), { roles: ['coach'], dateOfBirth: adultDob });
    const writes = socialdb.log.filter((l) => l.table !== 'profiles' || (l.row as Record<string, unknown>)?.date_of_birth);
    expect(writes[writes.length - 1]).toMatchObject({ table: 'profiles', op: 'update', row: { date_of_birth: adultDob } });
  });

  it('ignores roles it must never grant, and needs at least one valid role', async () => {
    expect(parseRoles(['club_admin', 'merchant', 'coach', 'coach', 7])).toEqual(['coach']);
    expect(await completeSocialOnboarding(google(), { roles: ['club_admin'], dateOfBirth: adultDob })).toEqual({ success: false, error: 'Choose at least one role.' });
    expect(socialdb.tables.profiles[0].date_of_birth).toBeNull();
  });

  it('refuses a missing or impossible date and writes nothing', async () => {
    for (const dateOfBirth of [undefined, '', 'not-a-date', '2999-01-01', '1800-01-01']) {
      const res = await completeSocialOnboarding(google(), { roles: ['player'], dateOfBirth });
      expect(res.success).toBe(false);
    }
    expect(socialdb.tables.profiles[0].date_of_birth).toBeNull();
    expect(socialdb.tables.user_roles).toHaveLength(1);
  });

  it('does not overwrite a date of birth that is already saved', async () => {
    socialdb.tables.profiles[0].date_of_birth = adultDob;
    const res = await completeSocialOnboarding(google(), { roles: ['player'], dateOfBirth: '2015-01-01' });
    expect(res.success).toBe(false);
    expect(socialdb.tables.profiles[0].date_of_birth).toBe(adultDob);
  });

  it('creates the profile when the sign-in callback never got to', async () => {
    socialdb.reset();
    const res = await completeSocialOnboarding(google('g2'), { roles: ['player'], dateOfBirth: adultDob });
    expect(res.success).toBe(true);
    expect(socialdb.tables.profiles[0]).toMatchObject({ id: 'g2', date_of_birth: adultDob });
  });
});
