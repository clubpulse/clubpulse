import { NextRequest } from 'next/server';

const mockCreate = jest.fn();
jest.mock('@anthropic-ai/sdk', () => jest.fn().mockImplementation(() => ({
  messages: { create: (...args: unknown[]) => mockCreate(...args) },
})));

const getRequestAuth = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: (...args: unknown[]) => getRequestAuth(...args),
}));

type Row = Record<string, unknown>;
type AdminState = { tables: Record<string, Row[]>; performanceReads: string[] };

jest.mock('@/lib/supabase/admin', () => {
  const state: AdminState = {
    tables: { club_members: [], match_performances: [], form_ratings: [], coaching_bookings: [] },
    performanceReads: [],
  };

  function from(table: string) {
    const preds: Array<(row: Row) => boolean> = [];
    const eqs: Array<[string, unknown]> = [];
    let single = false;
    const chain: Record<string, unknown> = {};
    chain.select = () => chain;
    chain.eq = (key: string, value: unknown) => { eqs.push([key, value]); preds.push((row) => row[key] === value); return chain; };
    chain.in = (key: string, values: unknown[]) => { preds.push((row) => values.includes(row[key])); return chain; };
    chain.order = () => chain;
    chain.limit = () => chain;
    chain.maybeSingle = () => { single = true; return chain; };
    chain.then = (resolve: (value: unknown) => unknown) => {
      const rows = (state.tables[table] ?? []).filter((row) => preds.every((pred) => pred(row)));
      if (table === 'match_performances') {
        const userId = eqs.find(([key]) => key === 'user_id')?.[1];
        if (typeof userId === 'string') state.performanceReads.push(userId);
      }
      // PostgREST: maybeSingle errors when more than one row matches, and the data is null.
      if (single && rows.length > 1) {
        return resolve({ data: null, error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' } });
      }
      return resolve({ data: single ? rows[0] ?? null : rows, error: null });
    };
    return chain;
  }

  return { createAdminClient: () => ({ from }), state };
});

import { POST } from '@/app/api/analysis/player-report/route';

const { state } = jest.requireMock('@/lib/supabase/admin') as { state: AdminState };

const REPORT = {
  summary: 'Steady recent form.',
  battingAnalysis: 'Timing is tidy.',
  bowlingAnalysis: 'No bowling in this sample.',
  keyStrengths: ['timing'],
  focusAreas: ['fitness'],
  nextMatchTarget: 'Bat through twenty balls.',
  formRating: 'good',
  trend: 'steady',
};

function member(userId: string, clubId: string, role: string, active = true): Row {
  return { user_id: userId, club_id: clubId, role, is_active: active };
}

function performance(userId: string): Row {
  return {
    user_id: userId,
    match_date: '2026-06-01',
    opponent: 'Away side',
    runs_scored: 24,
    balls_faced: 20,
    overs_bowled: 0,
    runs_conceded: 0,
    wickets_taken: 0,
    catches: 0,
    run_outs: 0,
    dismissal_type: 'bowled',
  };
}

function post(callerId: string, userId?: string) {
  getRequestAuth.mockResolvedValue({ user: { id: callerId } });
  return new NextRequest('http://localhost/api/analysis/player-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userId === undefined ? {} : { userId }),
  });
}

beforeEach(() => {
  delete process.env.UNDER_18_LOCK_ENABLED;
  mockCreate.mockReset();
  mockCreate.mockResolvedValue({ content: [{ type: 'text', text: JSON.stringify(REPORT) }] });
  state.tables.club_members = [];
  state.tables.match_performances = [];
  state.tables.form_ratings = [];
  state.tables.coaching_bookings = [];
  state.performanceReads = [];
});

describe('POST /api/analysis/player-report', () => {
  it('lets a player read their own report', async () => {
    state.tables.match_performances = [performance('player')];
    const own = await POST(post('player'));
    expect(own.status).toBe(200);
    expect((await own.json()).matchesAnalysed).toBe(1);
    const named = await POST(post('player', 'player'));
    expect(named.status).toBe(200);
    expect(mockCreate).toHaveBeenCalled();
  });

  it.each(['coach', 'club_admin'])('lets a %s of the same club read the player', async (role) => {
    state.tables.club_members = [member('staff', 'club-a', role), member('player', 'club-a', 'player')];
    state.tables.match_performances = [performance('player')];
    const res = await POST(post('staff', 'player'));
    expect(res.status).toBe(200);
    expect((await res.json()).report.summary).toBe(REPORT.summary);
    expect(state.performanceReads).toEqual(['player']);
  });

  it('refuses a coach from a different club', async () => {
    state.tables.club_members = [member('coach', 'club-a', 'coach'), member('player', 'club-b', 'player')];
    state.tables.match_performances = [performance('player')];
    const res = await POST(post('coach', 'player'));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('You can only view a report for a player you coach.');
    expect(mockCreate).not.toHaveBeenCalled();
    expect(state.performanceReads).toEqual([]);
  });

  it('lets a coach of several clubs read a player in one of those clubs', async () => {
    state.tables.club_members = [
      member('coach', 'club-a', 'coach'),
      member('coach', 'club-b', 'coach'),
      member('player', 'club-b', 'player'),
      member('stranger', 'club-c', 'player'),
    ];
    state.tables.match_performances = [performance('player'), performance('stranger')];
    const allowed = await POST(post('coach', 'player'));
    expect(allowed.status).toBe(200);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const refused = await POST(post('coach', 'stranger'));
    expect(refused.status).toBe(403);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(state.performanceReads).toEqual(['player']);
  });

  it('refuses a player who asks for someone else', async () => {
    state.tables.club_members = [member('asker', 'club-a', 'player'), member('player', 'club-a', 'player')];
    state.tables.match_performances = [performance('player')];
    const res = await POST(post('asker', 'player'));
    expect(res.status).toBe(403);
    expect(mockCreate).not.toHaveBeenCalled();
    expect(state.performanceReads).toEqual([]);
  });

  it('ignores a membership that is not active', async () => {
    state.tables.match_performances = [performance('player')];
    state.tables.club_members = [member('coach', 'club-a', 'coach', false), member('player', 'club-a', 'player')];
    expect((await POST(post('coach', 'player'))).status).toBe(403);
    state.tables.club_members = [member('coach', 'club-a', 'coach'), member('player', 'club-a', 'player', false)];
    expect((await POST(post('coach', 'player'))).status).toBe(403);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('lets a coach with a confirmed booking read that player, and ignores a pending one', async () => {
    state.tables.club_members = [member('coach', 'club-a', 'coach'), member('player', 'club-b', 'player')];
    state.tables.match_performances = [performance('player')];
    state.tables.coaching_bookings = [{ id: 'booking-1', coach_user_id: 'coach', player_user_id: 'player', status: 'pending' }];
    expect((await POST(post('coach', 'player'))).status).toBe(403);
    state.tables.coaching_bookings = [{ id: 'booking-1', coach_user_id: 'coach', player_user_id: 'player', status: 'confirmed' }];
    expect((await POST(post('coach', 'player'))).status).toBe(200);
  });
});
