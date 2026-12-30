'use client';
// Phase 11 stream A preview: surfaces that had no static evidence. Every value is SYNTHETIC; nothing is real data.
// The error states are reached by interacting with the REAL components; the capture script answers their routes with synthetic errors.
import type { ReactNode } from 'react';
import '@/components/phase08c/p8c.css';
import { KitDiscountsView } from '@/components/kit/KitDiscountsView';
import { CodeCard, MemberRow } from '@/components/club/JoinManager';
import { JoinView } from '@/components/club/JoinView';
import type { KitReward, KitRedemption } from '@/lib/types/kit-discounts';

const Box = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) => (
  <section style={{ padding: 16, maxWidth: wide ? undefined : 760 }}>
    <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {label}</p>
    {children}
  </section>
);

const rw = (id: string, title: string, brand: string, cost: number, extra: Partial<KitReward> = {}): KitReward => ({
  id, title, brand, creds_cost: cost, category: 'Batting', description: 'Sample deal for this preview. Not a live merchant offer.',
  discount_percent: 15, is_active: true, stock_count: undefined, ...extra,
});
const REWARDS: KitReward[] = [
  rw('k1', '15% off bats', 'Example Bat Co', 1000),
  rw('k2', '10% off pads and gloves', 'Sample Protect Ltd', 2500, { discount_percent: 10 }),
  rw('k3', '20% off whites', 'Sample Clothing', 800, { discount_percent: 20, stock_count: 0 }),
];
const REDEMPTIONS: KitRedemption[] = [
  { id: 'r1', user_id: 'u', reward_id: 'k1', creds_spent: 1000, redeemed_at: '2026-12-20T10:00:00Z', status: 'fulfilled', fulfilment_data: { voucherCode: 'SAMPLE-0001' }, reward: REWARDS[0] },
  { id: 'r2', user_id: 'u', reward_id: 'k2', creds_spent: 2500, redeemed_at: '2026-12-24T10:00:00Z', status: 'pending', fulfilment_data: {}, reward: REWARDS[1] },
];

export function KitPreview({ state }: { state: 'populated' | 'empty' | 'short' }) {
  return (
    <Box label={`kit discounts page, ${state}: the real presentational component, synthetic data`} wide>
      {state === 'empty'
        ? <KitDiscountsView rewards={[]} redemptions={[]} balance={0} />
        : <KitDiscountsView rewards={REWARDS} redemptions={REDEMPTIONS} balance={state === 'short' ? 300 : 2350} />}
    </Box>
  );
}

export function JoinCodePreview({ hasCode }: { hasCode: boolean }) {
  return (
    <Box label={hasCode ? 'join code card with a code' : 'join code card, no code yet (Make a code can be tried; the capture script answers with a synthetic error)'}>
      <div className="p8c"><CodeCard clubId="example-club" code={hasCode ? 'SAMPLE-4821' : null} link={hasCode ? 'https://example.invalid/join/SAMPLE-4821' : null} /></div>
    </Box>
  );
}

export function JoinMembersPreview() {
  return (
    <Box label="join manager members: pending and verified (Approve and Remove can be tried; the capture script answers with a synthetic error)">
      <div className="p8c"><div className="p8c-plate"><ul className="p8c-members">
        <MemberRow clubId="example-club" userId="u1" name="Sample Player A" status="pending" />
        <MemberRow clubId="example-club" userId="u2" name="Sample Player B" status="verified" />
      </ul></div></div>
    </Box>
  );
}

export function JoinViewPreview({ empty }: { empty?: boolean }) {
  return (
    <Box label={`full join view, ${empty ? 'nobody waiting' : 'populated'}`} wide>
      <JoinView clubId="example-club" clubName="Example Cricket Club" code="SAMPLE-4821" link="https://example.invalid/join/SAMPLE-4821"
        pending={empty ? [] : [{ userId: 'u1', name: 'Sample Player A' }, { userId: 'u3', name: 'Sample Player C' }]}
        verified={empty ? [] : [{ userId: 'u2', name: 'Sample Player B' }]} />
    </Box>
  );
}
