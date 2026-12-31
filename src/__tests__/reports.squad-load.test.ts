/** @jest-environment node */
import { reportPlainText } from '@/lib/reports/model';

type Row = Record<string, unknown>;

const tables: Record<string, Row[]> = {
  coach_profiles: [],
  dbs_checks: [],
  coaching_bookings: [],
  profiles: [],
  analysis_results: [],
};

function chain(table: string) {
  const preds: Array<(row: Row) => boolean> = [];
  let single = false;
  const api: Record<string, unknown> = {};
  api.select = () => api;
  api.eq = (key: string, value: unknown) => { preds.push((row) => row[key] === value); return api; };
  api.in = (key: string, values: unknown[]) => { preds.push((row) => values.includes(row[key])); return api; };
  api.neq = (key: string, value: unknown) => { preds.push((row) => row[key] !== value); return api; };
  api.order = () => api;
  api.limit = () => api;
  api.maybeSingle = () => { single = true; return api; };
  api.then = (resolve: (value: unknown) => unknown) => {
    const rows = (tables[table] ?? []).filter((row) => preds.every((pred) => pred(row)));
    return resolve({ data: single ? rows[0] ?? null : rows, error: null });
  };
  return api;
}

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ from: (table: string) => chain(table) }),
}));

jest.mock('@/lib/account/lock', () => ({
  accountLockFor: async (_admin: unknown, userId: string) => ({
    locked: false, reason: null, junior: userId.startsWith('j'), message: null,
  }),
}));

import { loadSquadReport } from '@/lib/reports/load';

describe('squad report loader', () => {
  beforeEach(() => {
    tables.coach_profiles = [{ id: 'cp1', user_id: 'coach-1' }];
    tables.dbs_checks = [{ user_id: 'coach-1', status: 'valid', expiry_date: null }];
    tables.profiles = [
      { id: 'coach-1', full_name: 'Coach One', display_name: 'Coach One' },
      { id: 'p-confirmed', full_name: 'Confirmed Player', display_name: 'Confirmed Player' },
      { id: 'p-completed', full_name: 'Completed Player', display_name: 'Completed Player' },
      { id: 'p-pending', full_name: 'Pending Player', display_name: 'Pending Player' },
      { id: 'p-noshow', full_name: 'No Show Player', display_name: 'No Show Player' },
      { id: 'p-mixed', full_name: 'Mixed Player', display_name: 'Mixed Player' },
    ];
    tables.coaching_bookings = [
      { coach_user_id: 'coach-1', player_user_id: 'p-confirmed', status: 'confirmed' },
      { coach_user_id: 'coach-1', player_user_id: 'p-completed', status: 'completed' },
      { coach_user_id: 'coach-1', player_user_id: 'p-pending', status: 'pending' },
      { coach_user_id: 'coach-1', player_user_id: 'p-noshow', status: 'no_show' },
      { coach_user_id: 'coach-1', player_user_id: 'p-mixed', status: 'pending' },
      { coach_user_id: 'coach-1', player_user_id: 'p-mixed', status: 'confirmed' },
      { coach_user_id: 'coach-1', player_user_id: 'p-mixed', status: 'completed' },
    ];
    tables.analysis_results = [
      { user_id: 'p-pending', analysis_type: 'pose', created_at: '2026-12-20T10:00:00Z', result_json: { overall: 91 }, coaching_paragraph: 'Pending analysis', session_id: 's-pending' },
      { user_id: 'p-noshow', analysis_type: 'pose', created_at: '2026-12-20T10:00:00Z', result_json: { overall: 88 }, coaching_paragraph: 'No show analysis', session_id: 's-noshow' },
      { user_id: 'p-confirmed', analysis_type: 'pose', created_at: '2026-12-21T10:00:00Z', result_json: { overall: 70 }, coaching_paragraph: 'Confirmed analysis', session_id: 's-confirmed' },
    ];
  });

  it('includes players with a confirmed or completed booking and counts only those sessions', async () => {
    const loaded = await loadSquadReport({ viewerId: 'coach-1' });
    expect(loaded.access).toEqual({ ok: true, subjectId: 'coach-1' });
    const text = reportPlainText(loaded.doc!);
    expect(text).toContain('Confirmed Player');
    expect(text).toContain('Completed Player');
    expect(text).toContain('Mixed Player');
    expect(text).toMatch(/Mixed Player[\s\S]*2/);
  });

  it('leaves out players whose only bookings are pending or no-show, including their analysis', async () => {
    const loaded = await loadSquadReport({ viewerId: 'coach-1' });
    const text = reportPlainText(loaded.doc!);
    expect(text).not.toContain('Pending Player');
    expect(text).not.toContain('No Show Player');
    expect(text).not.toContain('Pending analysis');
    expect(text).not.toContain('No show analysis');
  });

  it('refuses a viewer who is not a coach', async () => {
    tables.coach_profiles = [];
    await expect(loadSquadReport({ viewerId: 'coach-1' })).resolves.toMatchObject({ access: { ok: false, status: 403 } });
  });
});
