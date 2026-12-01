import { renderToStaticMarkup } from 'react-dom/server';

const isPlatformAdmin = jest.fn((_userId: string) => false);
const isClubAdmin = jest.fn(async (_userId: string, _clubId: string) => false);
const getLatestPulseScore = jest.fn();
const getPulseHistory = jest.fn();
const getClubIdForUser = jest.fn();

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'user-1' }) }));
jest.mock('@/lib/auth/admin', () => ({
  isPlatformAdmin: (userId: string) => isPlatformAdmin(userId),
  isClubAdmin: (userId: string, clubId: string) => isClubAdmin(userId, clubId),
}));
jest.mock('@/lib/actions/pulse-score', () => ({
  getLatestPulseScore: (clubId: string) => getLatestPulseScore(clubId),
  getPulseHistory: (clubId: string, weeks: number) => getPulseHistory(clubId, weeks),
  getClubIdForUser: () => getClubIdForUser(),
}));

import PulseScorePage from '@/app/(dashboard)/pulse-score/page';

const score = {
  score: 70,
  calculated_at: '2026-12-01T00:00:00.000Z',
  snapshot_week: '2026-11-30',
  component_scores: {
    scores_activity: 1, availability: 1, mentor: 1, community: 1, volunteer: 1, fixture: 1,
  },
};

beforeEach(() => {
  isPlatformAdmin.mockReset();
  isClubAdmin.mockReset();
  isPlatformAdmin.mockReturnValue(false);
  isClubAdmin.mockResolvedValue(false);
  getClubIdForUser.mockResolvedValue('club-1');
  getPulseHistory.mockResolvedValue({ success: true, data: [] });
  getLatestPulseScore.mockResolvedValue({ success: false, error: 'No pulse score found' });
});

const html = async () => renderToStaticMarkup(await PulseScorePage());

describe('pulse score recalculate button', () => {
  it('tells a member with no score yet that their club admin can calculate the first one', async () => {
    const out = await html();
    expect(out).toContain('Your club admin can calculate the first score');
    expect(out).not.toContain('Recalculate Now');
  });

  it('shows the button to a club admin when there is no score yet', async () => {
    isClubAdmin.mockResolvedValue(true);
    const out = await html();
    expect(out).toContain('Recalculate Now');
    expect(out).not.toContain('Your club admin can calculate the first score');
  });

  it('hides the button from a member once a score exists', async () => {
    getLatestPulseScore.mockResolvedValue({ success: true, data: score });
    const out = await html();
    expect(out).not.toContain('Recalculate Now');
    expect(out).not.toContain('Your club admin can calculate the first score');
  });

  it('shows the button to a platform admin without asking the club-admin lookup', async () => {
    isPlatformAdmin.mockReturnValue(true);
    getLatestPulseScore.mockResolvedValue({ success: true, data: score });
    const out = await html();
    expect(out).toContain('Recalculate Now');
    expect(isClubAdmin).not.toHaveBeenCalled();
  });
});
