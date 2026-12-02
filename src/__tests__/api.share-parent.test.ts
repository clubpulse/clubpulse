const getRequestAuth = jest.fn();
const accountLockFor = jest.fn();
const awardLaunch = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: (...a: unknown[]) => accountLockFor(...a), underEighteenLockEnabled: () => process.env.UNDER_18_LOCK_ENABLED === 'true' }));
jest.mock('@/lib/scores/launch', () => ({
  awardLaunch: (...a: unknown[]) => awardLaunch(...a),
  launchScoresEnabled: () => process.env.LAUNCH_SCORES_ENABLED === 'true',
  LAUNCH_ERRORS: { already_awarded: 'You have already claimed this today.', account_locked: 'Waiting for a parent.' },
}));
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/home/share-parent/route';

const call = () => POST(new NextRequest('http://x/api/home/share-parent', { method: 'POST' }));

describe('POST /api/home/share-parent', () => {
  beforeEach(() => { jest.resetAllMocks(); delete process.env.LAUNCH_SCORES_ENABLED; delete process.env.UNDER_18_LOCK_ENABLED; getRequestAuth.mockResolvedValue({ user: { id: 'u1' } }); });
  it('needs a signed-in user', async () => { getRequestAuth.mockResolvedValue({ user: null }); expect((await call()).status).toBe(401); });
  it('refuses an adult', async () => { accountLockFor.mockResolvedValue({ junior: false, locked: false }); expect((await call()).status).toBe(403); });
  it('refuses a locked junior while the lock is on', async () => {
    process.env.UNDER_18_LOCK_ENABLED = 'true'; accountLockFor.mockResolvedValue({ junior: true, locked: true, message: 'Waiting' });
    expect((await call()).status).toBe(403); expect(awardLaunch).not.toHaveBeenCalled();
  });
  it('counts as done and pays nothing with launch Scores off', async () => {
    accountLockFor.mockResolvedValue({ junior: true, locked: false });
    expect(await (await call()).json()).toEqual({ ok: true, amount: 0 }); expect(awardLaunch).not.toHaveBeenCalled();
  });
  it('pays 5 once a day with launch Scores on', async () => {
    process.env.LAUNCH_SCORES_ENABLED = 'true'; accountLockFor.mockResolvedValue({ junior: true, locked: false });
    awardLaunch.mockResolvedValue({ ok: true, amount: 5 });
    expect(await (await call()).json()).toMatchObject({ ok: true, amount: 5 });
    awardLaunch.mockResolvedValue({ ok: false, error: 'already_awarded' });
    expect(await (await call()).json()).toMatchObject({ ok: true, amount: 0, already: true });
  });
});
