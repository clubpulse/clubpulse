# Copy corrections report (CR-G)

Authority: owner approval, Tue 29 December 2026, 09:03, for factual public-facing copy corrections only. No product functionality, commercial rules, payments, schemas or flags were changed.

## Changes

| # | Where | Before | After | Evidence |
|---|---|---|---|---|
| 1 | `src/components/v6/pages-logic.ts` `scoresVals` (tier value display) | `f = n => '£' + (n / 500).toFixed(2)` | divides by `SCORES_PER_GBP` (100) from `src/lib/types/scores.ts`. 1,380 Scores now shows £13.80 (was £2.76); Legend 5,520 shows £55.20 | The function returns a display view model only (labels, colours, strings). It is called by Pricing, Scores and Players page components for text and has no payment, payout or entitlement path. Test `cr-g.copy-corrections.test.ts` |
| 2 | `v6/site-content.ts` (three benefit tags), `lib/marketing/site-data.json` | `Parent Pass · £4.99/mo` | `Parent Pass · £2.99/mo` | Plan source of truth `src/lib/payments/plans.ts`: parent/pass `pence: 299`; the plan card in `site-content.ts` already said £2.99 |
| 3 | Wellness copy: `v6/site-content.ts`, `v6/HomeV6.tsx`, `v6/V6Nav.tsx`, `features/WellnessPage.tsx`, `site-data.json` | "ten second check-in on sleep, soreness and energy", "three five-step bars", HUD "10 s"/"30 s" | "short daily check-in on sleep, mood, soreness and stress", "four quick ratings", HUD "Ratings 4" | Product check-in has four scales: `src/lib/wellness/readiness.ts` (sleep, mood, soreness, stress, averaged over 4), `service.ts`, `eligibility.ts`. No source defines a ten second duration, so the time claim was removed rather than restated |
| 4 | Community reaction: `v6/site-content.ts`, `features/CommunityPage.tsx`, `features/roleSections.tsx`, `v6/home.template.tsx`, `v6/subpage.template.tsx`, `site-data.json` | "Respect" / "Respect and Reply" | "Applaud" / "Applaud and Reply" | `src/components/community/Feed.tsx` ("Applaud"/"Applauded") and `expo/app/community/feed.tsx` (`applaud`, "Give Applause") |
| 5 | `src/app/scores/page.tsx` metadata description | "Players, Coaches and Parents earn Scores through everyday cricket activity. 100 Scores = £1." | "Players earn Scores for clips, lessons, Net Challenges and training streaks; coaches and parents earn them too. 100 Scores = £1." | Earning list in `scoresVals` (clip, lesson, challenge, streak, referral) |

Tests: new `src/__tests__/cr-g.copy-corrections.test.ts` (3 tests). No existing test asserted the old copy, so nothing was changed in `CHANGED_TESTS.md`.

## Findings not changed (files owned by other streams or out of authority)

- `src/components/public/home/sections.tsx` lines 160 and 162 (CR-A): "sleep, soreness and energy", "three five-step ratings", and the aria-label of the illustration. Needs "sleep, mood, soreness and stress" and four ratings.
- `src/components/public/pages/roles/PlayersPage.tsx` line 20 (CR-D): "Ten seconds on sleep, soreness and energy."
- `src/app/pillars/[slug]/page.tsx` already overrides the Wellness metadata description correctly.
- `src/components/features/SupportPages.tsx` line 111 and `src/app/features/scores/page.tsx` still carry "everyday cricket activity". Both are legacy: `/features/scores` redirects to `/scores`, and `SupportPages` is imported nowhere. Left alone.
- Academy "10-second check" in `IqBite.tsx` is a different feature (Academy bites) and was not touched.

## Waitlist "500 Scores joining bonus" (not changed)

The value is defined in code: `approve_waiting_list_entry(p_entry_id, p_joining_bonus INTEGER DEFAULT 500)` in `supabase/migrations/20261024000048_waiting_list.sql`, and the awarded amount is stored per entry (`joining_bonus_awarded`). The public text (`src/app/waitlist/[clubId]/page.tsx`, `src/components/waiting-list/JoinForm.tsx`) matches the 500 default. At the standard rate 500 Scores is £5. It is a bonus amount, not a conversion rate, and `src/lib/types/scores.ts` states joining bonuses are separate from the conversion constant. No change needed; the owner may confirm the figure is intended. The Scout page's derived match statistics are unchanged.

## Text-only diff check

`docs/design-v7-clean/rc2/copy/text-only-diff-check.js` on the working tree: 174 tokens checked, 21 flagged. 20 flags are `motion.ts` (CR-A's authorised replay change, not copy). The other is the added import of `SCORES_PER_GBP` in `pages-logic.ts`, which is the intended display fix.

## Checks

Targeted Jest (new test, `rc2.companion-scores-facts`, `payments-pricing`), ESLint on changed paths, `lint:emoji` and `tsc` (excluding a pre-existing `site-motion-gates` error from CR-A's uncommitted work) pass.
