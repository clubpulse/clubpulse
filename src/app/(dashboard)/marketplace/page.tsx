import { requireUser } from '@/lib/auth/server';
import { getRewardsCatalogue } from '@/lib/marketplace/service';
import { listMemberOffers } from '@/lib/rewards/offers';
import { RewardsTabs } from '@/components/marketplace/RewardsTabs';
import { OFFERS_EMPTY_NOTE } from '@/lib/rewards/v1';

type Tab = 'offers' | 'cashback' | 'gift' | 'redeemed';

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab } = await searchParams;
  const [catalogue, live] = await Promise.all([
    getRewardsCatalogue(user.id),
    listMemberOffers(user.id).catch(() => ({ offers: [], emptyNote: OFFERS_EMPTY_NOTE })),
  ]);
  const initialTab: Tab = tab === 'cashback' || tab === 'gift' || tab === 'redeemed' ? tab : 'offers';
  return <RewardsTabs catalogue={catalogue} offers={live.offers} offersEmptyNote={live.emptyNote} initialTab={initialTab} />;
}
