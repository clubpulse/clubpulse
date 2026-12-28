# Pricing specification

Route `/pricing` (`?role=coaches|parents`, `?tab=clubs`). Component `public/pricing/PricingPage.tsx`. Headline "Find the right membership." Lede "Explore memberships for your role in cricket."

## Source of truth
`lib/payments/plans.ts` (`PLANS`). Player Free £0, Pro £9.99, Elite £14.99, Legend £19.99; Coach Free, Pro £9.99, Academy £14.99; Parent Pass £2.99. Names and prices unchanged. CTAs go to `/auth/sign-up?plan=<planSlug>` as before.

## Comparison
Accessible `<table>` with caption and column and row scope on desktop; definition-list cards under 640px. It lists only benefits that are available to every member. Previously advertised allowances (Coach AI sessions, Scores multipliers, linked-player limits, history length) are removed.

## Billing and clubs
Month on month. Individual memberships through Square (the code also holds Stripe plumbing; the public page states only what a member meets at checkout). Club plans are "coming": shown "from £29.99 a month" with enquiry registration, no club discount or 20% saving advertised as available.

## Commercial release blocker
Paid access is enforced only as a single yes or no on three AI routes (`getPaidAccess`); no code distinguishes one paid tier from another, and no coach or parent feature depends on a plan. See `../COMMERCIAL_READINESS_REGISTER.md`. The page therefore says "We are confirming exactly what each paid membership includes" and shows "To be confirmed". Before launch, the commercial owner must define at least one real differentiating benefit per paid tier and engineering must enforce it.
