/**
 * RC2-A: charity and club fee-offset conversion defaults are 100 Scores = GBP 1; stored overrides are never rewritten.
 * Decision: RC2 owner register (charity and fee-offset defaults, existing overrides preserved).
 */
import { readFileSync } from 'node:fs';
import { SCORES_PER_GBP } from '@/lib/types/scores';

const maybeSingle = jest.fn();
jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  }),
}));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'u1' }) }));

import { getCharitySettings } from '@/lib/actions/charity';

describe('charity settings fallback', () => {
  it('uses the standard rate when a club has no settings row', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    const res = await getCharitySettings('club-1');
    expect(res).toEqual({ success: true, data: { scores_per_pound: SCORES_PER_GBP, is_enabled: true } });
    expect(SCORES_PER_GBP).toBe(100);
  });
  it('returns a club\'s stored override exactly as stored', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { scores_per_pound: 250, is_enabled: true }, error: null });
    const res = await getCharitySettings('club-1');
    expect(res).toEqual({ success: true, data: { scores_per_pound: 250, is_enabled: true } });
  });
});

describe('default migration', () => {
  const sql = readFileSync('supabase/migrations/20261229000003_charity_fee_offset_default_100.sql', 'utf8');
  const code = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  it('changes only the two column defaults to 100', () => {
    expect(code).toMatch(/ALTER TABLE public\.club_fee_settings ALTER COLUMN scores_per_pound SET DEFAULT 100/);
    expect(code).toMatch(/ALTER TABLE public\.charity_settings\s+ALTER COLUMN scores_per_pound SET DEFAULT 100/);
  });
  it('rewrites no row and no history', () => {
    expect(code).not.toMatch(/\bUPDATE\b|\bDELETE\b|\bINSERT\b|\bDROP\b|\bTRUNCATE\b/i);
  });
});

describe('no source file still carries a conflicting charity or fee-offset fallback', () => {
  it.each([
    'src/lib/actions/charity.ts',
    'src/lib/actions/fee-offsets.ts',
    'src/app/(admin)/admin/club/charity/actions.ts',
    'src/app/(dashboard)/charity/page.tsx',
    'src/components/fee-offset/FeeSettingsForm.tsx',
  ])('%s has no literal 500 or 1000 rate', (file) => {
    const src = readFileSync(file, 'utf8');
    expect(src).not.toMatch(/scores_per_pound:\s*(500|1000)\b/);
    expect(src).not.toMatch(/\?\?\s*(500|1000)\b/);
  });
});
