// The Latest fix card on Home shows the player's real one-sentence fix from their latest clip, on web and phone.
const rows: Array<{ created_at: string; coaching_paragraph: string | null; result_json: unknown }> = [];

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      for (const m of ['select', 'eq', 'gte', 'order', 'limit']) q[m] = chain;
      q.then = (res: (v: unknown) => unknown) => res({ data: table === 'analysis_results' ? rows : [] });
      return q;
    },
  }),
}));
jest.mock('@/lib/scores/launch', () => ({
  launchSummaryFor: async () => ({ weekly: 0, season: 0, personalBest: 0, isPersonalBest: false }),
  weekStartOf: () => '2026-12-14',
}));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: async () => null, underEighteenLockEnabled: () => false }));
jest.mock('@/lib/actions/coaching', () => ({ getMyCoachingRequests: async () => ({ success: true, data: [] }) }));
jest.mock('@/lib/mobile/club-data', () => ({ getAdminClubIds: async () => [], listApprovals: async () => [] }));

import { getHomeCards } from '@/lib/home/cards';

const fixCard = async () => (await getHomeCards('player', 'user-1')).find((c) => c.key === 'fix')!;

describe('Home Latest fix card', () => {
  beforeEach(() => { rows.length = 0; });

  it('shows the plain fix saved with a new clip, not the generic line', async () => {
    rows.push({ created_at: '2026-12-17T10:00:00Z', coaching_paragraph: 'Two lines.', result_json: { overall: 72, summary: { wentWell: 'Your balance looked solid.', oneFix: 'Keep your head still through contact.', nextDrill: 'Ten slow shadow reps before your next session.' } } });
    const c = await fixCard();
    expect(c.detail).toBe('Keep your head still through contact.');
    expect(c.detail).not.toBe('Your last clip was marked.');
    expect(c.headline).toBe('72/100');
  });

  it('shows the first sentence of an older long paragraph', async () => {
    rows.push({ created_at: '2026-12-01T10:00:00Z', coaching_paragraph: 'Your front foot lands late. Then a long paragraph follows with plenty more detail about every measure.', result_json: { overall: 60 } });
    expect((await fixCard()).detail).toBe('Your front foot lands late.');
  });

  it('keeps the honest empty state when there is no clip', async () => {
    expect((await fixCard()).detail).toMatch(/Film a shot or a delivery/);
  });
});
