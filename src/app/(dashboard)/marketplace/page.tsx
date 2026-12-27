import { requireUser } from '@/lib/auth/server';
import { getRewardsCatalogue } from '@/lib/marketplace/service';
import { RewardsTabs } from '@/components/marketplace/RewardsTabs';

type Tab = 'offers' | 'cashback' | 'gift';

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab } = await searchParams;
  const catalogue = await getRewardsCatalogue(user.id);
  const initialTab: Tab = tab === 'cashback' || tab === 'gift' ? tab : 'offers';
  return <RewardsTabs catalogue={catalogue} initialTab={initialTab} />;
}
