const getRequestAuth = jest.fn();
const accountLockFor = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: (...a: unknown[]) => accountLockFor(...a), refuseIfLocked: async () => null }));
jest.mock('@/lib/scores/launch', () => ({
  ...jest.requireActual('@/lib/scores/launch'),
  launchSummaryFor: async () => ({ weekly: 120, season: 900, personalBest: 120, isPersonalBest: true }),
}));
jest.mock('@/lib/profile/service', () => ({
  fetchWallet: async () => ({ success: true, data: { flexi_balance: 200, reward_balance: 80 } }),
}));
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/home/scores/route';

const call = async () => (await GET(new NextRequest('http://x/api/home/scores'))).json();

describe('GET /api/home/scores', () => {
  beforeEach(() => getRequestAuth.mockResolvedValue({ supabase: {}, user: { id: 'u1' } }));
  it('needs a signed-in user', async () => { getRequestAuth.mockResolvedValue({ user: null }); expect((await GET(new NextRequest('http://x/api/home/scores'))).status).toBe(401); });
  it('gives an adult the Feed post and not the parent share', async () => {
    accountLockFor.mockResolvedValue({ junior: false, locked: false, reason: null });
    const b = await call();
    expect(b).toMatchObject({ weekly: 120, best: 120, season: 900, isPersonalBest: true, weeklyMax: 865, resets: 'Monday', balance: 280 });
    const keys = b.table.map((r: { key: string }) => r.key);
    expect(keys).toContain('launch_feed_post'); expect(keys).not.toContain('launch_share_parent');
  });
  it('gives a junior the parent share and not the Feed post', async () => {
    accountLockFor.mockResolvedValue({ junior: true, locked: false, reason: null });
    const keys = (await call()).table.map((r: { key: string }) => r.key);
    expect(keys).toContain('launch_share_parent'); expect(keys).not.toContain('launch_feed_post');
  });
});
