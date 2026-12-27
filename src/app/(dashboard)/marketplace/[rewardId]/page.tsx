import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getRewardsCatalogue } from '@/lib/marketplace/service';
import { RedeemButton } from '@/components/marketplace/RedeemButton';
import { formatScores } from '@/lib/utils/format';
import { GIFT_BRANDS, GIFT_SOON_NOTE } from '@/lib/rewards/v1';

// One offer or one gift card, by its catalogue id. Redeemed with the same button as the Rewards tabs.
export default async function RewardPage({ params }: { params: Promise<{ rewardId: string }> }) {
  const { rewardId } = await params;
  const user = await requireUser();
  const c = await getRewardsCatalogue(user.id);
  const offer = c.offers.find((o) => o.id === rewardId);
  const gift = c.giftCards.find((g) => g.id === rewardId);
  if (!offer && !gift) notFound();

  const title = offer ? offer.name : `\u00A3${gift!.valueGbp} e-gift card`;
  const cost = offer ? offer.cost : gift!.cost;
  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: "'Inter', sans-serif" }}>
      <Link href={`/marketplace?tab=${offer ? 'offers' : 'gift'}`} style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)', textDecoration: 'none' }}>Back to Rewards</Link>
      <div style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '20px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '22px', color: '#fff', margin: 0 }}>{title}</h1>
        <p style={{ margin: 0, fontSize: '14px', color: 'rgba(255,255,255,0.72)', lineHeight: 1.6 }}>{offer ? offer.description : `UK e-gift card for ${GIFT_BRANDS} and more. We email your card.`}</p>
        <p style={{ margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '32px', color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>{formatScores(cost)} Scores</p>
        <p style={{ margin: 0, fontSize: '12px', color: 'rgba(255,255,255,0.72)' }}>You have {formatScores(c.balance)}</p>
        <RedeemButton kind={offer ? 'offer' : 'gift'} rewardId={(offer ?? gift)!.id} title={title} cost={cost} balance={c.balance} available={(offer ?? gift)!.available} unavailableNote={GIFT_SOON_NOTE} />
      </div>
    </div>
  );
}
