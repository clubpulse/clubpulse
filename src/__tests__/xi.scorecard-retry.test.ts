/** @jest-environment node */

const maybeSingle = jest.fn();
const eq = jest.fn();
const select = jest.fn();
const from = jest.fn();

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ from: (...a: unknown[]) => from(...a) }),
}));
jest.mock('@/lib/account/lock', () => ({ isLocked: jest.fn() }));
jest.mock('@/lib/xi/client', () => ({ xiSyncPerformance: jest.fn() }));
jest.mock('@/lib/xi/scores', () => ({ awardXi: jest.fn() }));

import { loadCompletedScorecardPerformance, matchRef } from '@/lib/xi/sync';

const SCORECARD = '11111111-1111-4111-8111-111111111111';
const row = {
  user_id: 'u1', runs: 32, balls_faced: 20, fours: 4, sixes: 1, overs_bowled: 3.4,
  runs_conceded: 18, wickets: 1, catches: 1, run_outs: 0, stumpings: 0, how_out: 'caught',
};

beforeEach(() => {
  maybeSingle.mockReset(); eq.mockReset(); select.mockReset(); from.mockReset();
  eq.mockReturnValue({ eq, maybeSingle });
  select.mockReturnValue({ eq });
  from.mockReturnValue({ select });
});

describe('loadCompletedScorecardPerformance', () => {
  it('returns nothing for a made-up scorecard', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null });
    expect(await loadCompletedScorecardPerformance(SCORECARD, 'u1')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('refuses a player who is not on the card', async () => {
    maybeSingle
      .mockResolvedValueOnce({ data: { id: SCORECARD, match_date: '2026-12-01', opposition: 'Town', status: 'completed' } })
      .mockResolvedValueOnce({ data: null });
    expect(await loadCompletedScorecardPerformance(SCORECARD, 'u2')).toEqual({ ok: false, reason: 'not_on_card' });
  });

  it('reads stats from the completed card, using the scorecard id as the match id', async () => {
    maybeSingle
      .mockResolvedValueOnce({ data: { id: SCORECARD, match_date: '2026-12-01', opposition: 'Town', status: 'completed' } })
      .mockResolvedValueOnce({ data: row });
    const out = await loadCompletedScorecardPerformance(SCORECARD, 'u1');
    expect(out).toMatchObject({ ok: true, matchId: SCORECARD, matchDate: '2026-12-01', opposition: 'Town', stats: { runs_scored: 32, wickets: 1, catches: 1 } });
    expect(matchRef(SCORECARD, 'u1')).toBe(`xi_match:${SCORECARD}:u1`);
  });

  it('refuses a card that is still being scored', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { id: SCORECARD, match_date: '2026-12-01', opposition: 'Town', status: 'our_batting' } });
    expect(await loadCompletedScorecardPerformance(SCORECARD, 'u1')).toEqual({ ok: false, reason: 'not_completed' });
  });
});
