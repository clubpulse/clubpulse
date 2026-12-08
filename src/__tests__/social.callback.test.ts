// /auth/callback after a Google or Apple sign-in: a new account is sent to onboarding, an unverified provider email is
// refused, a linked email account goes straight on, and no provider can supply a date of birth.
import { makeUser, socialdb } from './helpers/socialdb';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => require('./helpers/socialdb').client() }));
jest.mock('@/lib/community/guardian-consent', () => ({ requestGuardianConsentFromSignup: jest.fn(async () => undefined), requestGuardianConsent: jest.fn() }));

const exchangeCodeForSession = jest.fn();
const verifyOtp = jest.fn();
const getUser = jest.fn();
const signOut = jest.fn();
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { exchangeCodeForSession, verifyOtp, getUser, signOut } }) }));

import { GET } from '@/app/auth/callback/route';
import { requestGuardianConsentFromSignup } from '@/lib/community/guardian-consent';

const call = (qs: string) => GET(new Request(`https://www.shiftup.club/auth/callback?${qs}`));
const location = (res: Response) => new URL(res.headers.get('location')!);

beforeEach(() => {
  socialdb.reset();
  exchangeCodeForSession.mockReset().mockResolvedValue({ error: null });
  getUser.mockReset(); signOut.mockReset().mockResolvedValue({ error: null }); verifyOtp.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('first Google sign-in', () => {
  it('creates the profile and sends the new account to onboarding, keeping where they were headed', async () => {
    getUser.mockResolvedValue({ data: { user: makeUser('g1', [{ provider: 'google', email: 'ada@example.com' }], { user_metadata: { full_name: 'Ada Lovelace' } }) } });
    const res = await call('code=abc&next=%2Fanalyse');
    const to = location(res);
    expect(to.pathname).toBe('/auth/onboarding');
    expect(to.searchParams.get('next')).toBe('/analyse');
    expect(socialdb.tables.profiles[0]).toMatchObject({ id: 'g1', full_name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(socialdb.tables.profiles[0].date_of_birth).toBeUndefined();
  });

  it('does not let a next address leave the site', async () => {
    getUser.mockResolvedValue({ data: { user: makeUser('g1', [{ provider: 'google', email: 'ada@example.com' }]) } });
    const to = location(await call('code=abc&next=%2F%2Fevil.example'));
    expect(to.origin).toBe('https://www.shiftup.club');
    expect(to.searchParams.get('next')).toBe('/dashboard');
  });
});

describe('Apple', () => {
  it('sends a new Apple account to onboarding the same way, with a verified "true" string from Apple', async () => {
    getUser.mockResolvedValue({ data: { user: makeUser('a1', [{ provider: 'apple', email: 'abc@privaterelay.appleid.com', verified: 'true' }]) } });
    expect(location(await call('code=abc')).pathname).toBe('/auth/onboarding');
  });
});

describe('a finished account', () => {
  it('goes straight to where it was headed once a date of birth is saved', async () => {
    socialdb.reset({ profiles: [{ id: 'g1', date_of_birth: '1990-04-01' }] });
    getUser.mockResolvedValue({ data: { user: makeUser('g1', [{ provider: 'google', email: 'ada@example.com' }]) } });
    const to = location(await call('code=abc&next=%2Fanalyse'));
    expect(to.pathname).toBe('/analyse');
  });
});

describe('the provider cannot supply a date of birth', () => {
  it('ignores a date of birth placed in the metadata of a Google-only account', async () => {
    const forged = makeUser('g1', [{ provider: 'google', email: 'kid@example.com' }], { user_metadata: { date_of_birth: '1980-01-01', guardian_email: 'x@example.com' } });
    getUser.mockResolvedValue({ data: { user: forged } });
    const to = location(await call('code=abc'));
    expect(to.pathname).toBe('/auth/onboarding');
    expect(socialdb.tables.profiles[0].date_of_birth).toBeUndefined();
    expect(requestGuardianConsentFromSignup).not.toHaveBeenCalled();
  });
});

describe('account linking', () => {
  it('signs into the existing email account when Google reports the same verified address, with no second profile', async () => {
    socialdb.reset({ profiles: [{ id: 'e1', date_of_birth: '1995-06-01', full_name: 'Ada' }], user_roles: [{ user_id: 'e1', role: 'player', is_primary: true }] });
    const linked = makeUser('e1', [{ provider: 'email', email: 'ada@example.com' }, { provider: 'google', email: 'ada@example.com' }]);
    getUser.mockResolvedValue({ data: { user: linked } });
    const to = location(await call('code=abc'));
    expect(to.pathname).toBe('/dashboard');
    expect(socialdb.tables.profiles).toHaveLength(1);
    expect(socialdb.tables.user_roles).toHaveLength(1);
  });

  it('still reads the sign-up date of birth for a linked email account that has none yet', async () => {
    socialdb.reset({ profiles: [{ id: 'e1', date_of_birth: null }] });
    const linked = makeUser('e1', [{ provider: 'email', email: 'ada@example.com' }, { provider: 'google', email: 'ada@example.com' }], { user_metadata: { date_of_birth: '2001-02-03' } });
    getUser.mockResolvedValue({ data: { user: linked } });
    await call('code=abc');
    expect(socialdb.tables.profiles[0].date_of_birth).toBe('2001-02-03');
  });

  it('refuses a provider address that is not verified: signs out and creates nothing', async () => {
    getUser.mockResolvedValue({ data: { user: makeUser('g9', [{ provider: 'google', email: 'ada@example.com', verified: false }]) } });
    const to = location(await call('code=abc'));
    expect(to.pathname).toBe('/auth/sign-in');
    expect(to.searchParams.get('error')).toBe('social-email-unverified');
    expect(signOut).toHaveBeenCalled();
    expect(socialdb.tables.profiles).toHaveLength(0);
  });
});

describe('everything else is as it was', () => {
  it('does not send an email sign-up with no date of birth to onboarding from the callback', async () => {
    getUser.mockResolvedValue({ data: { user: makeUser('p1', [{ provider: 'email', email: 'ada@example.com' }]) } });
    expect(location(await call('code=abc')).pathname).toBe('/dashboard');
  });
  it('sends a failed code exchange back to sign-in', async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: 'bad code' } });
    const to = location(await call('code=abc'));
    expect(to.pathname).toBe('/auth/sign-in');
    expect(to.searchParams.get('error')).toBe('auth-code-error');
  });
  it('passes the provider error on', async () => {
    const to = location(await call('error=access_denied&error_description=User%20cancelled'));
    expect(to.searchParams.get('detail')).toBe('User cancelled');
  });
  it('sends a password recovery link to the reset page, not onboarding', async () => {
    verifyOtp.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: makeUser('e1', [{ provider: 'email', email: 'ada@example.com' }]) } });
    expect(location(await call('token_hash=h&type=recovery')).pathname).toBe('/auth/reset-password');
  });
});
