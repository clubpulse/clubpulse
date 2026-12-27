/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';

const SCORECARD = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

const getRequestAuth = jest.fn();
const syncPlayerToXi = jest.fn();
const loadCompletedScorecardPerformance = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/xi/sync', () => ({
  syncPlayerToXi: (...a: unknown[]) => syncPlayerToXi(...a),
  loadCompletedScorecardPerformance: (...a: unknown[]) => loadCompletedScorecardPerformance(...a),
}));

import { POST } from '@/app/api/xi/sync-match/route';

const call = (body: unknown) => POST(new NextRequest('http://localhost/api/xi/sync-match', { method: 'POST', body: JSON.stringify(body) }));
const ok = { synced: true, scores: 3, result: { fantasy_points: 40, rewards_points: 4, new_wallet_balance: 9, tier_multiplier: 1, breakdown: { batting: 30, bowling: 0, fielding: 10, bonuses: 0 } } };
const cardStats = { runs_scored: 32, balls_faced: 20, fours: 4, sixes: 1, overs_bowled: 3.4, runs_conceded: 18, wickets: 1, catches: 1, run_outs: 0, stumpings: 0 };
const loaded = { ok: true as const, matchId: SCORECARD, matchDate: '2026-12-01', opposition: 'Town', stats: cardStats };

beforeEach(() => {
  getRequestAuth.mockReset(); syncPlayerToXi.mockReset(); loadCompletedScorecardPerformance.mockReset();
  getRequestAuth.mockResolvedValue({ user: { id: 'u1' } });
  syncPlayerToXi.mockResolvedValue(ok);
  loadCompletedScorecardPerformance.mockResolvedValue(loaded);
});

describe('POST /api/xi/sync-match', () => {
  it('needs a signed-in user', async () => {
    getRequestAuth.mockResolvedValueOnce({ user: null });
    expect((await call({})).status).toBe(401);
  });

  it('refuses a made-up match id', async () => {
    expect((await call({ match_id: 'made-up-match', match_date: '2026-12-01', runs_scored: 99, player_of_match: true })).status).toBe(400);
    loadCompletedScorecardPerformance.mockResolvedValueOnce({ ok: false, reason: 'not_found' });
    expect((await call({ match_id: OTHER, runs_scored: 99, player_of_match: true })).status).toBe(404);
    expect(syncPlayerToXi).not.toHaveBeenCalled();
  });

  it('refuses a signed-in user who is not on the scorecard', async () => {
    loadCompletedScorecardPerformance.mockResolvedValueOnce({ ok: false, reason: 'not_on_card' });
    const r = await call({ match_id: SCORECARD, runs_scored: 50, player_of_match: true });
    expect(r.status).toBe(403);
    expect(loadCompletedScorecardPerformance).toHaveBeenCalledWith(SCORECARD, 'u1');
    expect(syncPlayerToXi).not.toHaveBeenCalled();
  });

  it('ignores player_of_match and body stats, and uses the completed scorecard', async () => {
    const r = await call({
      match_id: SCORECARD, match_date: '1999-01-01', opposition: 'Invented',
      runs_scored: 200, balls_faced: 10, wickets: 9, player_of_match: true,
    });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j).toMatchObject({ synced: true, fantasy_points: 40, scores_earned: 3 });
    expect(syncPlayerToXi).toHaveBeenCalledWith({
      userId: 'u1', matchId: SCORECARD, matchDate: '2026-12-01', opposition: 'Town', stats: cardStats,
    });
    expect(syncPlayerToXi.mock.calls[0][0].playerOfMatch).toBeUndefined();
  });

  it('still retries a real completed match the player is on', async () => {
    const r = await call({ match_id: SCORECARD });
    expect(r.status).toBe(200);
    expect(syncPlayerToXi).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1', matchId: SCORECARD, stats: cardStats }));
  });

  it('is calm when the account is not linked, locked, or The XI is down', async () => {
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'not_linked' });
    expect((await call({ match_id: SCORECARD })).status).toBe(202);
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'account_locked' });
    expect((await call({ match_id: SCORECARD })).status).toBe(403);
    syncPlayerToXi.mockResolvedValueOnce({ synced: false, reason: 'xi_unavailable' });
    expect((await call({ match_id: SCORECARD })).status).toBe(202);
  });

  it('no longer touches the old tables or RPC', () => {
    const src = readFileSync('src/app/api/xi/sync-match/route.ts', 'utf8');
    expect(src).not.toMatch(/match_performances|wallet_transactions|increment_wallet_flexi/);
    expect(src).not.toMatch(/player_of_match === true|body\.player_of_match/);
  });
});
