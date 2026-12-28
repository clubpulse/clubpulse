import '@/components/phase10c/p10c.css';
import { requireUser } from '@/lib/auth/server';
import { getKitRewards, getMyKitRedemptions, getMyCredsBalance } from '@/lib/actions/kit-discounts';
import { KitRewardCard } from '@/components/kit/KitRewardCard';
import { RedemptionHistory } from '@/components/kit/RedemptionHistory';

export default async function KitDiscountsPage() {
  const user = await requireUser();

  const [rewardsResult, redemptionsResult, balanceResult] = await Promise.all([
    getKitRewards(),
    getMyKitRedemptions(user.id),
    getMyCredsBalance(user.id),
  ]);

  const rewards = rewardsResult.success ? rewardsResult.data : [];
  const redemptions = redemptionsResult.success ? redemptionsResult.data : [];
  const balance = balanceResult.success ? balanceResult.data.total : 0;

  return (
    <div className="p10c" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <section className="p10c-head">
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1>Kit &amp; Equipment Discounts</h1>
            <p>Spend your Scores on cricket kit deals from top brands</p>
          </div>
          <div className="p10c-figure" style={{ minWidth: 160 }}>
            <span>Your balance</span>
            <b style={{ color: '#C6FF1A' }}>{balance.toLocaleString('en-GB')} Scores</b>
          </div>
        </div>
      </section>

      <section>
        <h2 className="p10c-h2">Available Deals</h2>
        {rewards.length === 0 ? (
          <div className="p10c-plate p10c-note" style={{ textAlign: 'center', padding: '40px 24px' }}>
            <b>No kit deals available right now — check back soon</b>
            We&apos;re negotiating new deals with kit suppliers for club members.
          </div>
        ) : (
          <div className="p10c-grid">
            {rewards.map((reward) => (
              <KitRewardCard key={reward.id} reward={reward} balance={balance} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="p10c-h2">My Redemptions</h2>
        <RedemptionHistory redemptions={redemptions} />
      </section>
    </div>
  );
}
