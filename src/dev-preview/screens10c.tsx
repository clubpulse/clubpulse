// Phase 10 stream C preview registry (web closure). Only that stream edits this file.
import type { Screen } from './screens';
import { PlanStatesPreview, PlanOptionsPreview, PlanNeededPreview, PacksPreview, OffersPreview, RedeemPreview, BookingsPreview, FormsPreview, PageWrap } from './phase10c';

export const SCREENS_10C: Screen[] = [
  { id: 'p10c-plan-states', priority: 1, title: 'Membership states on /plan', component: 'PlanStatusPanel', state: 'populated', render: () => <PlanStatesPreview /> },
  { id: 'p10c-plan-options', priority: 1, title: 'Plan options, individual', component: 'PlanOptions', state: 'populated', render: () => <PlanOptionsPreview kind="individual" /> },
  { id: 'p10c-plan-addon', priority: 2, title: 'Plan options, club add-on', component: 'PlanOptions', state: 'club-addon', render: () => <PlanOptionsPreview kind="club_addon" /> },
  { id: 'p10c-plan-needed', priority: 1, title: 'Plan needed, web', component: 'PlanNeeded', state: 'web', render: () => <PlanNeededPreview inApp={false} /> },
  { id: 'p10c-plan-needed-app', priority: 2, title: 'Plan needed, in app', component: 'PlanNeeded', state: 'in-app', render: () => <PlanNeededPreview inApp /> },
  { id: 'p10c-packs', priority: 1, title: 'Scores packs', component: 'ScoresPacksPanel', state: 'populated', render: () => <PacksPreview state="populated" /> },
  { id: 'p10c-packs-empty', priority: 2, title: 'Scores packs, empty', component: 'ScoresPacksPanel', state: 'empty', render: () => <PacksPreview state="empty" /> },
  { id: 'p10c-offer-tiles', priority: 1, title: 'Offer tiles', component: 'OfferCard', state: 'populated', render: () => <OffersPreview part="tiles" /> },
  { id: 'p10c-offer-sheet', priority: 1, title: 'Offer unlock sheet', component: 'OfferUnlockSheet', state: 'locked', render: () => <OffersPreview part="sheet-locked" /> },
  { id: 'p10c-offer-sheet-short', priority: 2, title: 'Offer unlock sheet, short of Scores', component: 'OfferUnlockSheet', state: 'short', render: () => <OffersPreview part="sheet-short" /> },
  { id: 'p10c-offer-sheet-unlocked', priority: 1, title: 'Offer unlock sheet, unlocked', component: 'OfferUnlockSheet', state: 'unlocked', render: () => <OffersPreview part="sheet-unlocked" /> },
  { id: 'p10c-redeem', priority: 2, title: 'Redeem button states', component: 'RedemptionModal', state: 'populated', render: () => <RedeemPreview /> },
  { id: 'p10c-bookings', priority: 1, title: 'My bookings', component: 'BookingsView', state: 'populated', render: () => <BookingsPreview state="populated" /> },
  { id: 'p10c-bookings-empty', priority: 2, title: 'My bookings, empty', component: 'BookingsView', state: 'empty', render: () => <BookingsPreview state="empty" /> },
  { id: 'p10c-rate', priority: 2, title: 'Rate a session', component: 'RateSessionForm', state: 'populated', render: () => <FormsPreview part="rate" /> },
  { id: 'p10c-create-listing', priority: 2, title: 'List a session', component: 'CreateListingForm', state: 'populated', render: () => <FormsPreview part="create" /> },
  { id: 'p10c-gift-cards', priority: 1, title: 'Gift cards', component: 'GiftCardsPage', state: 'populated', render: () => <PageWrap page="gift-cards" /> },
  { id: 'p10c-merchant-wallet', priority: 1, title: 'Merchant wallet', component: 'MerchantWalletPage', state: 'populated', render: () => <PageWrap page="merchant-wallet" /> },
  { id: 'p10c-scores-pay', priority: 1, title: 'Pay with Scores', component: 'ScoresPayPage', state: 'populated', render: () => <PageWrap page="scores-pay" /> },
];
