import { readFileSync } from 'fs';
import { join } from 'path';
import { SCORES_PER_GBP, CASHOUT_MARGIN } from '@/lib/types/scores';

const source = readFileSync(join(process.cwd(), 'src/lib/ai/companion.ts'), 'utf8');

describe('RC2 AI companion Scores facts', () => {
  it('states the standard conversion in line with the shared constant', () => {
    expect(SCORES_PER_GBP).toBe(100);
    expect(source).toContain(`${SCORES_PER_GBP} Scores = £1`);
  });
  it('no longer states the outdated 500 Scores conversion', () => {
    expect(source).not.toMatch(/500 Scores\s*=\s*£1/);
  });
  it('distinguishes standard conversion from reward pricing and club overrides', () => {
    expect(source).toMatch(/gift cards[^.]*reward tiers/);
    expect(source).toMatch(/club can set its own conversion/);
  });
  it('states the cash-out margin in line with the shared constant', () => {
    expect(CASHOUT_MARGIN).toBe(0.2);
    expect(source).toMatch(/20% margin/);
  });
});
