import { readFileSync } from 'fs';
import { join } from 'path';
import { scoresVals } from '@/components/v6/pages-logic';
import { PLANS } from '@/lib/payments/plans';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('creative redesign copy corrections (text only)', () => {
  it('shows tier values at the approved 100 Scores = £1', () => {
    const v = scoresVals({ role: 'players' }, () => {}) as { tiers: { name: string; scores: string; gbp: string }[] };
    const byName = Object.fromEntries(v.tiers.map((t) => [t.name, t]));
    expect(byName.Free.scores).toBe('1,380');
    expect(byName.Free.gbp).toBe('£13.80');
    expect(byName.Legend.scores).toBe('5,520');
    expect(byName.Legend.gbp).toBe('£55.20');
  });

  it('prices the Parent Pass at the plan source of truth', () => {
    const plan = PLANS.find((p) => p.role === 'parent' && p.key === 'pass');
    expect(plan?.pence).toBe(299);
    for (const f of ['src/components/v6/site-content.ts', 'src/lib/marketing/site-data.json']) {
      const s = read(f);
      expect(s).not.toContain('£4.99');
      expect(s).toContain('£2.99');
    }
  });

  it('names the Wellness scales and the Community reaction as the product does', () => {
    for (const f of ['src/components/v6/site-content.ts', 'src/components/v6/HomeV6.tsx', 'src/components/features/WellnessPage.tsx', 'src/components/features/CommunityPage.tsx', 'src/lib/marketing/site-data.json']) {
      const s = read(f);
      expect(s).not.toMatch(/soreness,? and energy/i);
      expect(s).not.toMatch(/ten seconds?|Respect and Reply/i);
    }
  });
});
