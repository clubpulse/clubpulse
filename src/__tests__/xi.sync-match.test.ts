/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';

const getRequestAuth = jest.fn();
const syncPlayerToXi = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/xi/sync', () => ({ syncPlayerToXi: (...a: unknown[]) => syncPlayerToXi(...a) }));

import { POST } from '@/app/api/xi/sync-match/route';

const call = (body: unknown) => POST(new NextRequest('http://localhost/api/xi/sync-match', { method: 'POST', body: JSON.stringify(body) }));
const ok = { synced: true, scores: 3, result: { fantasy_points: 40, rewards_points: 4, new_wallet_balance: 9, tier_multiplier: 1, breakdown: { batting: 30, bowling: 0, fielding: 10, bonuses: 0 } } };

beforeEach(() => {
  getRequestAuth.mockReset(); syncPlayerToXi.mockReset();
  getRequestAuth.mockResolvedValue({ user: { id: 'u1' } });
  syncPlayerToXi.mockResolvedValue(ok);
});

describe('POST /api/xi/sync-match', () => {
  it('needs a signed-in user', async () => {
    getRequestAuth.mockResolvedValueOnce({ user: null });
    expect((await call({})).status).toBe(401);
  });

  it('validates match id, date and stats', async () => {
    expect((await call({ match_date: '2026-12-01', runs_scored: 1 })).status).toBe(400);
    expect((await call({ match_id: 'm', runs_scored: 1 })).status).toBe(400);
    expect((await call({ match_id: 'm', match_date: '2026-12-01' })).status).toBe(400);
    expect((await call({ match_id: 'm', match_date: '2026-12-01', runs_scored: -1 })).status).toBe(400);
    expect(syncPlayerToXi).not.toHaveBeenCalled();
  });

  it('passes flat stats through and returns the XI result with the Scores earned', async () => {
    const r = await call({ match_id: 'm1', match_date: '2026-12-01', opposition: 'Town', runs_scored: 32, balls_faced: 20, overs_bowled: 3.4, wickets: 1, player_of_match: true });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j).toMatchObject({ synced: true, fantasy_points: 40, scores_earned: 3 });
    expect(syncPlayerToXi).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'u1', matchId: 'm1', matchDate: '2026-12-01', opposition: 'Town', playerOfMatch: true,
      stats: expect.objectContaining({ runs_scored: 32, balls_faced: 20, overs_bowled: 3.4, wickets: 1 }),
    }));
  });

  it('still accepts the older nested batting, bowling and fielding body', async () => {
    await call({ match_id: 'm1', match_date: '2026-12-01', batting: { runs: 10, balls: 8 }, bowling: { overs: 2, runs: 12, wickets: 2 }, fielding: { catches: 1 } });
    expect(syncPlayerToXi.mock.calls[0][0].stats).toMatchObject({ runs_scored: 10, balls_faced: 8, overs_bowled: 2, runs_conceded: 12, wickets: 2, catches: 1 });
  });

  it('is calm when the account is not linked, locked, or The XI is down', async () => {
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'not_linked' });
    expect((await call({ match_id: 'm', match_date: '2026-12-01', runs_scored: 1 })).status).toBe(202);
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'account_locked' });
    expect((await call({ match_id: 'm', match_date: '2026-12-01', runs_scored: 1 })).status).toBe(403);
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'xi_unavailable' });
    expect((await call({ match_id: 'm', match_date: '2026-12-01', runs_scored: 1 })).status).toBe(202);
  });

  it('no longer touches the old tables or RPC', () => {
    const src = readFileSync('src/app/api/xi/sync-match/route.ts', 'utf8');
    expect(src).not.toMatch(/match_performances|wallet_transactions|increment_wallet_flexi/);
  });
});
