/**
 * Phase 11C characterisation: pins the CURRENT rate split so a later
 * correction is a deliberate, reviewed change. Does not assert policy.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { SCORES_PER_GBP } from '@/lib/types/scores';
import { SCORES_PER_POUND } from '@/lib/payments/pricing';

describe('Phase 11C rate characterisation', () => {
  it('records the two coexisting TypeScript rates', () => {
    expect(SCORES_PER_GBP).toBe(100);
    expect(SCORES_PER_POUND).toBe(500);
  });

  it('records that the SQL cash-out rate is 500 Scores for 80p', () => {
    const sql = readFileSync(
      join(process.cwd(), 'supabase/migrations/20261111000001_scores_rate.sql'),
      'utf8',
    );
    expect(sql).toMatch(/0\.0016/);
    expect(sql).toMatch(/0\.2/);
  });

  it('records that the live gift-card tiers are not at the 500 rate', () => {
    const v1 = readFileSync(join(process.cwd(), 'src/lib/rewards/v1.ts'), 'utf8');
    expect(v1).toMatch(/500/);
    expect(v1).toMatch(/950/);
    expect(v1).toMatch(/2200|2,200/);
  });
});
