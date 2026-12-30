# Phase 09B report: Scores, Marketplace and discovery, Coach profiles

Presentation only, in the Phase 08A/08C pattern. All fixtures are synthetic and labelled in the preview. No data, handler, query, permission, price, fee, eligibility or booking logic was changed.

## Inventory (what exists)

Scores: `src/components/home/LaunchScoresView.tsx` (balance, weekly, best, season, earn rules; page `(dashboard)/launch-scores`), `src/components/profile/ScoresHistoryTable.tsx` (ledger; fields date, title, kind, signed amount only, no status field exists), `(dashboard)/points` (club points table), `src/app/scores` (public support page, untouched), `gift-cards`, `kit-discounts`, `merchant-wallet`, `scores-pay` pages (not restyled, see limits).
Marketplace: `src/components/marketplace/*` (RewardsTabs, OfferCard, OfferUnlockSheet, RedeemButton, RedemptionModal, RewardCard, RewardGrid, AwinMerchantCard), `(dashboard)/marketplace` and `[rewardId]`, shared `loading.tsx` skeleton.
Coaching and coaches: `(dashboard)/coaching` (browse, my bookings, coach dashboard), `src/components/coaching/CoachingCard`, `CoachDashboard`, `CreateListingForm`, `RateSessionForm`, `(dashboard)/coaches/[id]` with `src/components/coach/BookCoach`. `PlayersProgress.tsx` (stream C) and the qualifications page were not touched.

## Visual changelog

### Scores
- Scores screen: flat Graphite balance plate with a 3px lime rule replaces the gradient hero; large tabular Barlow Condensed figure; weekly, best and season as ruled stat plates; earn rules as a ruled list. Text and data identical.
- History: ruled table with tabular right-aligned amounts; direction (earned or spent) coloured from the sign of the recorded amount only. No statuses added.
- Points table: new `PointsView` with ranked ruled list, tabular scores, plain messages for junior, no club and load error (error plate has a pink rule).

### Marketplace and discovery
- Rewards: header plate with tabular balance, class-based plates for empty and cashback states, gift card grid with tabular cost. Global `.rewards-tabs`, `.offer-tile` styles untouched (global stylesheet is out of scope), so offer tiles look as before.
- Coaching browse: new `CoachingBrowseView` (44px filter chips with `aria-current`, grid, empty and no-club copy unchanged). `CoachingCard` face restyled: flat plate, tags, qualification tag, rating, cost and a lime Book button with navy text (was white on lime). Booking modal and its logic untouched.

### Coach profiles
- New `CoachProfileView`: DBS verified line, name in Barlow Condensed, and facts. Rating and experience, specialisations and bio are shown only when the record holds them (rating only when ratings exist). The page already selected these fields but did not show them. "DBS verified" remains supported because the page returns not found unless a valid DBS record exists. No qualification, safeguarding or other verification is implied.
- `BookCoach`: same breakdown lines, fees and text in tabular plates; checkout call unchanged.

## Preservation
Unchanged: Scores values and conversion, fees, commissions, price sheets, `feeBreakdown`, entitlements, junior and booking eligibility, `canBook`/`canUseScores`, server actions, API calls, data loaders, routes, flags. Pages `points`, `coaching` and `coaches/[id]` only swap markup for the new views and pass the same data. British English, no emojis, no em-dashes added to UI copy.

## Evidence
`docs/design-v7-clean/phase-09b/{before,after}-{scores,rewards,points,coaching,coach-profile}/` at 320, 390, 768, 1024, 1440, 1920 with `report.json` (no horizontal overflow in any capture). Populated, empty, unavailable and loading (shared skeleton `p9b-loading`) states. Before baseline is commit `f06ba394`; for points, coaching browse and coach profile the before preview renders a replica of the previous page markup because the old pages were not pure views. `nav-clearance-390.txt` (all clear). Recordings in `recordings/`: rewards tab navigation, offer sheet open and close (state change), coaching booking form (date and time, not submitted), coach profile promo code and Scores checkbox form (not submitted), each before and after.
Capture notes: static captures were taken against a dev server by 127.0.0.1, where Next blocks client hydration (dev origin check), so they show server-rendered output; recordings used localhost with CSP bypass and hydrate. A few `report.json` entries list dev-server noise (`Invalid or unexpected token` during hot reload, one 500 on cashback-soon at 768 and 1440 in the dev server); WebSocket hot-reload errors are filtered. Three before captures failed after retries (rewards-cashback-live-1920, rewards-redeemed-320, scores-history-empty-768) because the browser crashed under memory pressure; their after counterparts exist. The route loading screen is the shared skeleton, not edited.

## Limits
Verified in desktop Chrome (headless) against a dev server only. Not checked on authenticated flows, a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim is made. `gift-cards`, `kit-discounts`, `merchant-wallet`, `scores-pay`, `OfferUnlockSheet`, `RedemptionModal`, `CoachDashboard`, `CreateListingForm`, my-bookings tab and the OfferCard tile styling were not restyled. Unrenderable in preview: `OfferUnlockSheet` confirmation (needs server), checkout and booking submission (server actions), the authenticated `[rewardId]` page.

## Functional concerns, unchanged
Source: `docs/design-v7-clean/phase-04b/COMMERCIAL_AND_CONTENT_DISCREPANCIES.md`. Verified consistent in code: 500 Scores = £1 (`SCORES_PER_POUND = 500`), 5% marketplace fee, coach pays by default, £10 minimum coach price.
1. Stale Scores rate constant: `src/lib/types/scores.ts` declares `SCORES_PER_GBP = 100` ("100 Scores = £1"), used by `PlayPanel.tsx`, `WalletSummary.tsx`, `FeeSettingsForm.tsx` and the gift-card redemption fallback in `app/api/scores/redeem-gift-card/route.ts`, while the public site and `payments/pricing.ts` say 500.
2. Charity default fallback: `src/lib/actions/charity.ts` falls back to `scores_per_pound: 1000` when no row exists; migration default is 500.
3. "Never sold" versus Scores packs: public copy says Scores are never sold, but `src/lib/types/subscription.ts` defines Scores Packs sold at £1.50 per 500 Scores to clubs.
4. Cash-out margin: `CASHOUT_MARGIN = 0.2` (SHIFTUP keeps 20% when a club cashes out Scores through Scores Pay) is not mentioned in public Scores copy.
5. Juniors and Wellness open question.
6. Duplicate or unrenderable legacy routes.
7. Stripe versus Square wording.
Also: `JoinForm.tsx` shows "500 Scores joining bonus waiting for you". New observations: `OFFERS_EMPTY_NOTE` in `src/lib/rewards/v1.ts` contains an em-dash (shared copy file, not edited); `BookCoach` shows "Use my Scores (500 Scores = £1)" while the wallet components use the stale 100 constant (concern 1).
