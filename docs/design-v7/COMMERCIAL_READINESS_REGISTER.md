# Commercial readiness register

Status as of Phase 3 closure. Source inspection only; no commercial change was made. Production configuration (environment variables, Square and Stripe dashboards, database rows) was not read, and encrypted values were not accessed.

Legend: **I** implemented in code; **E** enforced by code; **C** production configuration (unverified here); **P** proposed only; **D** owner decision needed.

## 1. Correction to an earlier Phase 3 statement
Phase 3 documents said no code enforces paid entitlements. That was too broad. Enforcement exists but is binary: `getPaidAccess` (`lib/billing/access.ts`, `access-logic.ts`) allows any live paid plan, a platform admin, a free-list account (`FREE_ACCESS_EMAILS`) or staff of a paying club, and is used by the AI session report (`api/analysis/sessions/[id]/finish`), the AI coaching read (`api/analysis/coaching-read`) and the AI companion (`api/ai/companion`). While `NEXT_PUBLIC_PLAYER_CHECKOUT` is not `on`, everything is open (`reason: 'open'`). **No code distinguishes Pro from Elite from Legend, or Coach Pro from Coach Academy.** The commercial blocker stands: the tiers differ only in price.

## 2. Register

| Area | What exists | Status | Decision or gap |
|---|---|---|---|
| Player memberships (Free £0, Pro £9.99, Elite £14.99, Legend £19.99) | Prices in `lib/payments/plans.ts` (Square) and `lib/billing/player-plans.ts` (Stripe, same pence) | I, C | Define a real benefit per tier; today any paid tier is equivalent (D) |
| Coach memberships (Pro £9.99, Academy £14.99) | `plans.ts`, `plan_subscriptions` row on payment | I | No coach feature is gated by plan; benefits undefined (D) |
| Parent Pass £2.99 | `plans.ts`, `plan_subscriptions` | I | No parent feature gated by plan (D) |
| Club plans (from £29.99) | `TIER_CONFIG`, `club_subscriptions`, enquiry form; clubs "do not pay online" | I (data), P (public offer) | Public site says "coming"; no club discount or 20% saving advertised (D) |
| Verified-club-member saving | 20% in `priceCheckout`; `/plan` page says "20% comes off every plan" to verified club members | I, E | Public pages do not advertise it; confirm intended (D) |
| Feature entitlements | Binary paid gate on three AI routes only | E (binary) | Tier-level entitlements not implemented (D) |
| Usage allowances (Coach AI sessions, clip limits, linked juniors, history) | Not found in code | P | Removed from public copy in Phase 3; define or drop (D) |
| Checkout configuration | Square payment links (`lib/payments/checkout.ts`, `api/checkout`, `/checkout/start`); Stripe subscriptions for players (`api/player/plan`, `lib/stripe`) | I, C | Two billing stacks for player plans; choose one or document the split (D) |
| Payment providers | Square (all plan kinds, sessions); Stripe (player plan page, webhooks) | I, C | Public page says Square for individual memberships; Stripe path is reachable from `/plan` (D) |
| Online-payment switch | `NEXT_PUBLIC_PLAYER_CHECKOUT=on` gates **player** plans only, in `startCheckout` and the `/plan` page | I, C | Production value not read |
| Scores earning | Rewards V1 earning in migrations; public site states no amounts | I, C | Launch rules keep earning off at launch; confirm (D) |
| Scores conversion | 100 per £ (`SCORES_PER_GBP`), 500 per £ (checkout `SCORES_PER_POUND`), cash-out 500 = £0.80 | I, conflict | Five-fold inconsistency (see `SCORES_CONVERSION_AUDIT.md`) (D) |
| Scores spent on checkout | Up to the balance; a zero total unlocks the purchase immediately (`fulfilPayment`) | I | Interacts with the rate conflict (D) |
| Gift cards | `api/scores/redeem-gift-card`, `api/rewards/redeem-gift-card`, `/gift-cards`; tiers £5=500, £10=950, £25=2200 | I | Tiers imply 100 per £ (D) |
| Redemption | Rewards claim, offers, gift cards, cash-out SQL | I | Rate and tiers undecided (D) |
| Cancellation | `api/player/plan/cancel`; "Cancel my plan"; keeps plan to period end | I | Coach and parent cancellation route not confirmed |
| Refunds | `/refunds`: 14 days in full, then no refund of a started period; renewal complaints within 14 days | I (policy) | Refund process is manual; provider-side refunds not reviewed |
| Checkout product names | `analysis_review` is named "Clip or 3D review" at Square | I | Contains a 3D claim not supported elsewhere (D) |

## 3. Do public purchase entry points sell plans with unconfirmed benefits?

Yes, on the current code, subject to production configuration.

1. Every pricing CTA ("Choose Pro", "Choose Elite", "Choose Legend", coach and parent equivalents) links to `/auth/sign-up?plan=<slug>`; sign-up then sends the person to `/checkout/start?plan=<slug>`, which calls `startCheckout`.
2. **Player plans** are blocked unless `NEXT_PUBLIC_PLAYER_CHECKOUT=on` ("Online payment is not open yet"). Production value unknown.
3. **Coach (Pro, Academy) and Parent Pass are not behind that switch.** If Square is configured in production, a customer can pay for them today even though no coach or parent feature depends on the plan. If Square is not configured the user sees "Online payment is not switched on yet" after the payment record is created and marked failed.
4. If player checkout is switched on, a paid player gets the same binary access whichever tier they buy, so Elite and Legend sell at higher prices for no additional entitlement.
5. A signed-in adult can reach a second, Stripe-based path at `/plan` when the same switch is on.
6. The public comparison states Free includes film or upload for analysis. When payments are on, the AI coaching read and AI session report are paid-only. Whether the pose measurements stay free was not verified; confirm the Free row before launch.

## 4. Recommended release safeguard (not implemented)

Extend the existing switch pattern rather than building new payment logic:
- One server-side flag (for example `PLAN_CHECKOUT_ENABLED`, default off) checked at the top of `startCheckout` for **all** plan kinds, so coach and parent plans cannot be purchased until their benefits are defined. Session purchases (analysis review, one-to-one, small group) would remain governed by their own rules.
- While off, public pricing CTAs for paid tiers should read as an enquiry or waiting-list action (a copy change only), and the `/plan` page should show its existing "Online payment opens soon" state.
- Before turning it on: each paid tier has at least one enforced, documented difference; the Scores rate is settled; the Free row of the comparison is reconciled with `getPaidAccess`; the "Clip or 3D review" product name is corrected; refund handling for plan purchases is rehearsed on a test account.
- Check in the Square and Stripe dashboards, and in the production environment, whether any live subscriptions already exist for coach or parent plans.

## 5. Owner decision list
1. Benefits per paid tier (players, coaches, parent pass). 2. Single or split billing provider. 3. Scores rate and gift-card tiers. 4. Whether the verified-club 20% saving is public. 5. Club plan launch terms. 6. Whether earning is on at launch. 7. Whether to adopt the release safeguard above.

## Phase 4.1 note
No entitlement, paid-plan switch, Scores conversion, gift-card, earning/redemption or payment change was made. Coach AI now shows its paid-plan requirement before sending, using the existing `getPaidAccess` check. The 500-per-pound benchmark remains a proposal subject to commercial approval and migration planning. The Coach AI prompt conflict is logged in `phase-4-1/PHASE_7_EDITORIAL_REGISTER.md`.
