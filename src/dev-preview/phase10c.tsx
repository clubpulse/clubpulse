'use client';
// Phase 10C preview: remaining Phase 09 web closure surfaces.
// Every value is SYNTHETIC. Brands, names and codes are placeholders; nothing is real data.
// Components that fetch their own data are the real components: the capture script answers their routes with synthetic JSON.
import { useState, type ReactNode } from 'react';
import { PlanNeeded } from '@/components/plan/PlanNeeded';
import { PlanOptions } from '@/components/plan/PlanOptions';
import { PlanStatusPanel } from '@/components/phase10c/PlanStatusPanel';
import { BookingsView, type BookingRow } from '@/components/phase10c/BookingsView';
import { ScoresPacksPanel } from '@/components/club/ScoresPacksPanel';
import { OfferCard } from '@/components/marketplace/OfferCard';
import { OfferUnlockSheet } from '@/components/marketplace/OfferUnlockSheet';
import { RedemptionModal } from '@/components/marketplace/RedemptionModal';
import { RateSessionForm } from '@/components/coaching/RateSessionForm';
import { CreateListingForm } from '@/components/coaching/CreateListingForm';
import GiftCardsPage from '@/app/(dashboard)/gift-cards/page';
import MerchantWalletPage from '@/app/(dashboard)/merchant-wallet/page';
import ScoresPayPage from '@/app/(dashboard)/scores-pay/page';
import type { MemberOfferView } from '@/lib/awin/promotions';
import type { Reward } from '@/lib/types/reward';
import type { ScoresPack, ScoresPackPurchase } from '@/lib/types/subscription';

const Box = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) => (
  <section style={{ padding: 16, maxWidth: wide ? undefined : 760 }}>
    <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {label}</p>
    {children}
  </section>
);

const offerBase: MemberOfferView = {
  promotionId: 1, kind: 'voucher', badge: 'Voucher code', advertiserId: 1, advertiserName: 'Example Kit Co', title: '25% Off All orders Over £60',
  description: 'Sample offer', terms: 'Valid on orders over £60. Sample terms.', endDate: '2030-12-31T00:00:00Z', hasVoucherCode: true, scoreCost: 20,
  unlocked: false, usageType: 'repeatable', maxUses: null, usageLabel: 'Unlimited uses',
} as MemberOfferView;
const OFFERS: MemberOfferView[] = [
  offerBase,
  { ...offerBase, promotionId: 2, advertiserName: 'Sample Nutrition', title: '15% Off first order', usageType: 'one_time', usageLabel: 'One-time offer', scoreCost: 35 } as MemberOfferView,
  { ...offerBase, promotionId: 3, advertiserName: 'Example Kit Co', unlocked: true, voucherCode: 'SAMPLE25' } as MemberOfferView,
  { ...offerBase, promotionId: 4, advertiserName: 'Sample Nutrition', title: '15% Off first order', usageType: 'one_time', usageLabel: 'One-time offer', unlocked: true, voucherCode: 'SAMPLE15' } as MemberOfferView,
];

export function OffersPreview({ part }: { part: 'tiles' | 'sheet-locked' | 'sheet-short' | 'sheet-unlocked' }) {
  const [open, setOpen] = useState(part !== 'tiles');
  if (part === 'tiles') {
    return (
      <Box label="offer tiles: locked, one-time, unlocked, redeemed" wide>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {OFFERS.map((o) => <OfferCard key={o.promotionId} offer={o} onOpen={() => undefined} />)}
        </div>
      </Box>
    );
  }
  const offer = part === 'sheet-unlocked' ? OFFERS[2] : OFFERS[0];
  return (
    <Box label={`offer ${part.replace('-', ' ')}`}>
      <OfferCard offer={offer} onOpen={() => setOpen(true)} />
      {open && <OfferUnlockSheet offer={offer} balance={part === 'sheet-short' ? 5 : 2350} onClose={() => setOpen(false)} onUnlocked={() => undefined} />}
    </Box>
  );
}

const reward = (over: Partial<Reward>) => ({ id: 'r1', title: 'Sample kit voucher', creds_cost: 300, stock_count: 10, ...over }) as unknown as Reward;
export function RedeemPreview() {
  return (
    <Box label="redeem button states: can afford, short of Scores, out of stock">
      <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
        <RedemptionModal reward={reward({})} balance={500} />
        <RedemptionModal reward={reward({})} balance={120} />
        <RedemptionModal reward={reward({ stock_count: 0 })} balance={500} />
      </div>
    </Box>
  );
}

const pack = (id: string, name: string, scores: number, pence: number) => ({ id, name, scores_amount: scores, price_pence: pence, stripe_price_id: null, is_active: true, sort_order: 1, description: 'Sample pack', created_at: '2026-01-01T00:00:00Z' }) as ScoresPack;
const purchase = (id: string, scores: number, pence: number, st: 'pending' | 'succeeded' | 'failed') => ({ id, club_id: 'c', pack_id: 'p', purchased_by: 'u', scores_amount: scores, price_pence: pence, stripe_payment_intent: null, stripe_checkout_id: null, payment_status: st, credited_to_club: st === 'succeeded', credited_at: null, created_at: '2026-12-10T10:00:00Z' }) as ScoresPackPurchase;
export function PacksPreview({ state }: { state: 'populated' | 'empty' }) {
  const packs = state === 'empty' ? [] : [pack('a', 'Small pack', 2500, 1000), pack('b', 'Club pack', 12500, 4500), pack('c', 'Season pack', 50000, 15000)];
  const rec = state === 'empty' ? [] : [purchase('1', 2500, 1000, 'succeeded'), purchase('2', 12500, 4500, 'pending'), purchase('3', 2500, 1000, 'failed')];
  return <Box label={`Scores packs, ${state}`}><ScoresPacksPanel clubId="example" packs={packs} poolBalance={state === 'empty' ? 0 : 8400} recentPurchases={rec} /></Box>;
}

const BOOK = (id: string, status: string, over: Partial<BookingRow> = {}): BookingRow => ({ id, session_date: '2026-12-30', session_time: '18:00', status, scores_paid: 0, player_rating: null, listing: { title: 'One-to-one batting' }, ...over });
export function BookingsPreview({ state }: { state: 'populated' | 'empty' }) {
  const up = state === 'empty' ? [] : [BOOK('u1', 'confirmed', { scores_paid: 40 }), BOOK('u2', 'pending', { session_date: '2027-01-04' })];
  const past = state === 'empty' ? [] : [BOOK('p1', 'completed', { session_date: '2026-12-10' }), BOOK('p2', 'completed', { session_date: '2026-12-03', player_rating: 5, listing: { title: 'Pace bowling session' } }), BOOK('p3', 'cancelled', { session_date: '2026-11-28' })];
  return <Box label={`My bookings, ${state}`}><BookingsView upcoming={up} past={past} /></Box>;
}

export function PlanStatesPreview() {
  return (
    <Box label="membership states on /plan: confirming, active, past due, cancelled, junior, not yet open">
      <div className="p10c" style={{ display: 'grid', gap: 12 }}>
        <PlanStatusPanel title="Thank you">Your payment is being confirmed. This usually takes a few seconds: refresh this page shortly.</PlanStatusPanel>
        <PlanStatusPanel active title="Elite · £14.99 a month">Renews on 28 January 2027.</PlanStatusPanel>
        <PlanStatusPanel active tone="warn" title="Pro · £9.99 a month">Your last payment did not go through. Update your card to keep your plan.</PlanStatusPanel>
        <PlanStatusPanel active title="Pro · £9.99 a month">Cancelled. You keep your plan until 28 January 2027.</PlanStatusPanel>
        <PlanStatusPanel title="Junior account">A parent or guardian needs to choose and pay for a plan. Ask them to sign in to their own account.</PlanStatusPanel>
        <PlanStatusPanel title="Online payment opens soon">Until then, tell us which plan you would like and we will set it up for you.</PlanStatusPanel>
      </div>
    </Box>
  );
}
export function PlanOptionsPreview({ kind }: { kind: 'individual' | 'club_addon' }) {
  const offer = kind === 'individual'
    ? { kind, options: [{ plan: 'pro', label: 'Pro', pence: 999 }, { plan: 'elite', label: 'Elite', pence: 1499 }, { plan: 'legend', label: 'Legend', pence: 1999 }] }
    : { kind, options: [{ plan: 'elite', label: 'Elite member add-on', pence: 499 }] };
  return <Box label={`plan options, ${kind}`}><PlanOptions offer={offer as never} verifiedClubMember={kind === 'club_addon'} /></Box>;
}
export function PlanNeededPreview({ inApp }: { inApp: boolean }) {
  return <Box label={`plan needed, ${inApp ? 'inside the phone app' : 'web'}`}><PlanNeeded feature="Analysis" inApp={inApp} /></Box>;
}
export function FormsPreview({ part }: { part: 'rate' | 'create' }) {
  return (
    <Box label={part === 'rate' ? 'rate a session form' : 'list a session button (the form opens on click)'}>
      {part === 'rate' ? <RateSessionForm bookingId="sample" /> : <CreateListingForm clubId="example" />}
    </Box>
  );
}
export function PageWrap({ page }: { page: 'gift-cards' | 'merchant-wallet' | 'scores-pay' }) {
  return (
    <Box label={`${page}: the real page, data supplied by the capture script as synthetic JSON`} wide>
      {page === 'gift-cards' ? <GiftCardsPage /> : page === 'merchant-wallet' ? <MerchantWalletPage /> : <ScoresPayPage />}
    </Box>
  );
}
