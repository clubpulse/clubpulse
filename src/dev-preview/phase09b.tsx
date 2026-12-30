// Phase 09B preview: the real Scores, rewards, points table, coaching discovery and coach profile components with clearly labelled SYNTHETIC fixtures.
// Nothing here is real data. Names, clubs, offers and figures are invented placeholders.
import type { ReactNode } from 'react';
import { LaunchScoresView } from '@/components/home/LaunchScoresView';
import { ScoresHistoryTable } from '@/components/profile/ScoresHistoryTable';
import { RewardsTabs } from '@/components/marketplace/RewardsTabs';
import { PointsView, type PointsViewState } from '@/components/phase09b/PointsView';
import { CoachingBrowseView } from '@/components/phase09b/CoachingBrowseView';
import { CoachProfileView } from '@/components/phase09b/CoachProfileView';
import { CoachingCard } from '@/components/coaching/CoachingCard';
import { BookCoach } from '@/components/coach/BookCoach';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';
import type { LaunchScoresScreen } from '@/lib/scores/launch-screen';
import type { WalletTransaction } from '@/lib/types/scores';
import type { RewardsCatalogue } from '@/lib/marketplace/service';
import type { MemberOfferView } from '@/lib/awin/promotions';
import type { CoachingListing } from '@/lib/types/coaching';
import { COACHING_TYPE_CONFIG, type CoachingType } from '@/lib/types/coaching';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

const EARN = [
  { key: 'a', label: 'Log a practice session', points: 10 },
  { key: 'b', label: 'Complete a Net Lab drill', points: 25 },
  { key: 'c', label: 'Volunteer at a club event', points: 50 },
];
export function LaunchScoresPreview({ state }: { state: 'populated' | 'empty' | 'club-admin' }) {
  const base: LaunchScoresScreen = { weekly: 85, best: 140, season: 1260, isPersonalBest: false, weeklyMax: 0, resets: 'Monday', balance: 2350, table: [], earn: EARN, canEarn: true };
  const data: LaunchScoresScreen = state === 'empty' ? { ...base, weekly: 0, best: 0, season: 0, balance: 0 }
    : state === 'club-admin' ? { ...base, weekly: 0, best: 0, season: 0, balance: 0, earn: [], canEarn: false }
    : { ...base, isPersonalBest: true };
  return <Box label={`Scores screen, ${state}`}><LaunchScoresView data={data} kitDiscountsOpen={state === 'populated'} /></Box>;
}

const tx = (id: string, kind: WalletTransaction['kind'], title: string, amount: number, occurred_at: string): WalletTransaction => ({ id, kind, title, amount, occurred_at });
export function HistoryPreview({ state }: { state: 'populated' | 'empty' }) {
  const items = state === 'empty' ? [] : [
    tx('1', 'performance', 'Net session logged', 10, '2026-12-22T10:00:00Z'),
    tx('2', 'volunteering', 'Helped set up the indoor nets', 50, '2026-12-20T09:00:00Z'),
    tx('3', 'redemption', 'Sample gift card', -2500, '2026-12-18T16:00:00Z'),
    tx('4', 'steps', 'Daily steps', 15, '2026-12-17T20:00:00Z'),
    tx('5', 'shopping', 'Partner purchase', 40, '2026-12-12T12:00:00Z'),
  ];
  return <Box label={`Scores history, ${state}`}><div style={{ maxWidth: 720 }}><ScoresHistoryTable items={items} /></div></Box>;
}

const offer = (id: number, advertiserName: string, title: string, unlocked: boolean, usageType: 'one_time' | 'repeatable'): MemberOfferView => ({
  promotionId: id, kind: 'deal', badge: 'Partner deal', advertiserId: id, advertiserName, title, description: 'Sample offer for the preview only.',
  terms: null, endDate: null, hasVoucherCode: false, scoreCost: 500, unlocked, usageType, maxUses: usageType === 'one_time' ? 1 : null,
  usageLabel: usageType === 'one_time' ? 'One use' : 'Use as often as you like',
});
const CAT: RewardsCatalogue = {
  balance: 2350, canEarn: true, offers: [], cashback: { enabled: false, url: null }, giftCardsLive: false,
  giftCards: [
    { id: 'g1', slug: 'gift-5', title: 'Gift card', cost: 500, valueGbp: 5, brands: 'Sample brands', available: true },
    { id: 'g2', slug: 'gift-10', title: 'Gift card', cost: 950, valueGbp: 10, brands: 'Sample brands', available: true },
    { id: 'g3', slug: 'gift-25', title: 'Gift card', cost: 2200, valueGbp: 25, brands: 'Sample brands', available: false },
  ],
} as unknown as RewardsCatalogue;
const OFFERS: MemberOfferView[] = [
  offer(1, 'Sample Kit Store', '20% off all bats', false, 'repeatable'),
  offer(2, 'Placeholder Sports', '10% off footwear', false, 'one_time'),
  offer(3, 'Invented Outfitters', '15% off team wear', true, 'repeatable'),
  offer(4, 'Example Supplements', '5% off', true, 'one_time'),
];
export function RewardsPreview({ state }: { state: 'offers' | 'offers-empty' | 'cashback-soon' | 'cashback-live' | 'gift' | 'redeemed' | 'redeemed-empty' | 'club-admin' }) {
  const cat = { ...CAT, canEarn: state !== 'club-admin', cashback: state === 'cashback-live' ? { enabled: true, url: 'https://example.invalid/cashback' } : CAT.cashback };
  const tab = state === 'cashback-soon' || state === 'cashback-live' ? 'cashback' : state === 'gift' ? 'gift' : state.startsWith('redeemed') ? 'redeemed' : 'offers';
  const offers = state === 'offers-empty' || state === 'redeemed-empty' ? [] : state === 'redeemed' ? OFFERS : OFFERS;
  return <Box label={`Rewards, ${state}`}><RewardsTabs catalogue={cat} offers={offers} offersEmptyNote={null} initialTab={tab} /></Box>;
}

export function PointsPreview({ state }: { state: 'populated' | 'empty' | 'junior' | 'none' | 'error' }) {
  const table: PointsViewState = state === 'populated' ? { ok: true, clubName: 'Example Cricket Club', rows: Array.from({ length: 8 }, (_, i) => ({ name: `Sample Member ${String.fromCharCode(65 + i)}`, scores: 1840 - i * 215 })) }
    : state === 'empty' ? { ok: true, clubName: 'Example Cricket Club', rows: [] }
    : { ok: false, reason: state };
  return <Box label={`points table, ${state}`}><PointsView table={table} /></Box>;
}

const listing = (id: string, type: CoachingType, title: string, cost: number, extra: Partial<CoachingListing> = {}): CoachingListing => ({
  id, coach_user_id: 'c', club_id: 'example', title, description: 'Sample listing used only to preview the layout.', coaching_type: type, session_format: 'individual',
  duration_minutes: 45, max_players: 1, scores_cost: cost, is_active: true, total_sessions_delivered: 0, coach_profile: { full_name: 'Sample Coach' }, ...extra,
});
const LISTINGS: CoachingListing[] = [
  listing('1', 'batting', 'Front-foot drive fundamentals', 1500, { qualification: 'Sample qualification', location: 'Example Ground', avg_rating: 4.8, total_sessions_delivered: 23 }),
  listing('2', 'bowling', 'Seam position and wrist work', 2000, { session_format: 'group', max_players: 6, total_sessions_delivered: 4 }),
  listing('3', 'fielding', 'Catching under pressure', 0, { session_format: 'online' }),
  listing('4', 'fitness', 'Winter conditioning block', 4000, { location: 'Example Leisure Centre' }),
];
const chips = (active: CoachingType | null) => [
  { href: '#', label: 'All', active: !active },
  ...(Object.keys(COACHING_TYPE_CONFIG) as CoachingType[]).map((t) => ({ href: '#', label: COACHING_TYPE_CONFIG[t].label, active: active === t })),
];
export function CoachingBrowsePreview({ state }: { state: 'populated' | 'filtered' | 'empty' | 'no-club' | 'low-balance' }) {
  const shown = state === 'empty' || state === 'no-club' ? [] : state === 'filtered' ? LISTINGS.slice(0, 1) : LISTINGS;
  return (
    <Box label={`coaching browse, ${state}`}>
      <CoachingBrowseView chips={chips(state === 'filtered' ? 'batting' : null)} hasClub={state !== 'no-club'} count={shown.length}>
        {shown.map((l) => <CoachingCard key={l.id} listing={l} userBalance={state === 'low-balance' ? 100 : 5000} />)}
      </CoachingBrowseView>
    </Box>
  );
}

const SHEETS = [
  { kind: 'analysis_review' as const, title: 'Analysis review', blurb: 'An asynchronous review of your clip or 3D replay, with one clear coaching cue back.', pricePence: 1500, mode: 'coach_100' as never },
  { kind: 'one_to_one' as const, title: '1-to-1 coaching', blurb: 'A private coaching session with this coach.', pricePence: 3500, mode: 'coach_100' as never },
];
export function CoachProfilePreview({ state }: { state: 'full' | 'minimal' | 'no-prices' | 'junior-viewer' }) {
  const full = state === 'full';
  return (
    <Box label={`coach profile, ${state}`}>
      <CoachProfileView
        name="Sample Coach"
        bio={state === 'minimal' ? null : 'Placeholder biography written for the preview. It describes nothing real.'}
        specialisations={full ? ['Batting', 'Wicketkeeping'] : []}
        experienceYears={full ? 12 : null}
        avgRating={full ? 4.8 : null}
        totalRatings={full ? 31 : 0}
      >
        <BookCoach coachId="sample" sheets={state === 'no-prices' ? [] : SHEETS} canBook={state !== 'junior-viewer'} canUseScores={state !== 'junior-viewer'} />
      </CoachProfileView>
    </Box>
  );
}

export function LoadingPreview() { return <Box label="route loading skeleton (shared, not edited)"><AppRouteSkeleton /></Box>; }
