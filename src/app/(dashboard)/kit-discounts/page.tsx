import { requireUser } from '@/lib/auth/server';
import { getKitRewards, getMyKitRedemptions, getMyCredsBalance } from '@/lib/actions/kit-discounts';
import { KitDiscountsView } from '@/components/kit/KitDiscountsView';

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

  return <KitDiscountsView rewards={rewards} redemptions={redemptions} balance={balance} />;
}
