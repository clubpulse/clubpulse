// Launch-page server actions refuse a locked account before they write. The analysis save is the API
// route, which already refuses. The date-of-birth save and the guardian resend stay open.
const mockIsLocked = jest.fn<Promise<boolean>, [string]>();
jest.mock('@/lib/account/lock', () => {
  const actual = jest.requireActual('@/lib/account/lock') as typeof import('@/lib/account/lock');
  const isLocked = (id: string) => mockIsLocked(id);
  return {
    ...actual,
    isLocked,
    lockedAction: async (id: string) => (await isLocked(id) ? { success: false as const, error: actual.LOCKED_ACTION_ERROR } : null),
  };
});
// The age rule has its own tests (safeguarding.adult-features.test.ts). Here the person is an eligible adult.
jest.mock('@/lib/safeguarding/adult-features', () => ({
  ...jest.requireActual('@/lib/safeguarding/adult-features'),
  refuseIfAdultFeatureDenied: async () => null,
  adultFeatureAction: async () => null,
}));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'kid' }) }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => { throw new Error('db'); } }));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => { throw new Error('db'); } }));

import fs from 'fs';
import path from 'path';
import { LOCKED_ACTION_ERROR } from '@/lib/account/lock';
import { saveReadiness, setChecklistTick, saveMyRoutine, saveRecovery, deleteRecovery } from '@/lib/actions/wellness';
import { submitCheckin } from '@/lib/actions/wellbeing';
import { submitLessonAction, createPlanAction } from '@/lib/actions/academy';
import { checkIn, claimChallenge, confirmAdult } from '@/lib/actions/scores-engine';

const denied = { success: false, error: LOCKED_ACTION_ERROR };

describe('launch server actions and a locked account', () => {
  beforeEach(() => { mockIsLocked.mockReset(); mockIsLocked.mockResolvedValue(true); });

  it('refuses wellness, academy and scores writes, and does not touch the database', async () => {
    await expect(saveReadiness({})).resolves.toEqual(denied);
    await expect(setChecklistTick('sleep', true)).resolves.toEqual(denied);
    await expect(saveMyRoutine([])).resolves.toEqual(denied);
    await expect(saveRecovery({})).resolves.toEqual(denied);
    await expect(deleteRecovery('e1')).resolves.toEqual(denied);
    await expect(submitCheckin('c1', 3, 3)).resolves.toEqual(denied);
    await expect(checkIn()).resolves.toEqual(denied);
    await expect(claimChallenge('wellbeing')).resolves.toEqual(denied);
    await expect(confirmAdult()).resolves.toEqual(denied);
    await expect(submitLessonAction('stance', [0, 1, 2])).resolves.toEqual({ ok: false, error: LOCKED_ACTION_ERROR });
    await expect(createPlanAction({})).resolves.toEqual({ ok: false, error: LOCKED_ACTION_ERROR });
    expect(mockIsLocked).toHaveBeenCalledWith('kid');
  });

  it('lets an unlocked account through to the write', async () => {
    mockIsLocked.mockResolvedValue(false);
    await expect(saveReadiness({ sleep: 3, mood: 3, soreness: 3, stress: 3 })).rejects.toThrow('db');
  });

  it('academy, scores, wellness and wellbeing use the lock message', () => {
    for (const f of ['../lib/actions/academy.ts', '../lib/actions/scores-engine.ts', '../lib/actions/wellness.ts', '../lib/actions/wellbeing.ts']) {
      const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
      expect(src).toContain('lockedAction(');
      expect(src).not.toContain('LOCKED_ACTION_ERROR');
    }
  });

  it('analysis save already refuses on the API, and the guardian resend is not locked', () => {
    expect(fs.readFileSync(path.join(__dirname, '../app/api/analysis/save-result/route.ts'), 'utf8')).toContain('refuseIfLocked');
    const resend = fs.readFileSync(path.join(__dirname, '../lib/actions/guardian-consent.ts'), 'utf8');
    expect(resend).not.toMatch(/isLocked|refuseIfLocked|lockedAction/);
  });
});
