# Phase 11C: Junior Wellness safeguarding and eligibility decision

Status: DECISION DOCUMENT ONLY. No access rule, flag or content was changed. Junior access must not be expanded without policy review and owner approval. Grassroots-first stands: no blanket adult-only restriction is proposed.

## 1. What the code does today

The same question is answered three different ways.

1. Hub tabs hide Wellness and the senior Community for juniors (`src/lib/nav/hubs.ts` `hideForJunior: true`; `expo/lib/hubs.ts`; `expo/lib/roleTabs.ts`; comment in `src/lib/nav/bottom.ts`).
2. The web sidebar menu (`src/lib/nav/menu.ts`, about lines 94 to 105) lists all six Wellness links (`/wellness`, `/skills`, `/routine`, `/recovery`, `/fitness`, `/support`) with `for: ['player']` and no `adult: true`. `canSee` (line 286) only hides `adult` links from juniors, so a junior sees them in the sidebar.
3. Routes and APIs: `src/app/(dashboard)/wellness/**` call `requireUser()` only. `recovery` and `support` also read age to band content. `src/app/api/wellness/{readiness,fitness,recovery}/route.ts` call `refuseIfLocked` only. That blocks a junior only when `UNDER_18_LOCK_ENABLED=true` and the account is unconsented or locked. A consented junior is not blocked.

Public copy says the opposite of the sidebar: `src/components/v6/pages-logic.ts:40` "Wellness and soreness tracking are never shown on junior accounts." (protected file; do not edit without approval).

The native daily check-in (`expo/app/checkin.tsx`: sleep, mood, soreness; stress fixed at 3) posts to `/api/wellness/readiness`, so the readiness path is reachable from native for any signed-in role the route accepts.

Content is already junior-aware: age bands `under11`, `11-13`, `14-17`, `18plus` (`src/lib/wellness/fitness.ts`); ECB workload tables by age (`src/lib/academy-v1/{rules,age}.ts`, `MIN_AGE = 8`); under-13 support content leads with Childline and welfare. Coach visibility of readiness (`get_consented_readiness`) checks role, `share_readiness`, `is_junior`, a minimum of two entries, and never selects notes.

## 2. Decision by sub-feature

| Sub-feature | Current behaviour for a consented junior | Risk | Options |
| --- | --- | --- | --- |
| Readiness check-in (sleep, mood, soreness) | Reachable by API and native | Mood data about a child; coach sharing | A) Hide everywhere and enforce in the API. B) Keep for 14 to 17 only. C) Keep for all with consent and welfare signposting. |
| Fitness bands | Reachable by sidebar and route; bands by age | Low if bands are age-safe | A) Keep, bands already junior-aware. B) Hide under 11. |
| Recovery and bowler workload | Reachable; uses ECB age row | Low; matches ECB guidance | A) Keep. B) Keep with coach or guardian view. |
| Mental skills and routine | Reachable | Low | Keep. |
| Support | Reachable; under-13 sees Childline first | Positive safeguarding value | Keep for all ages. |

## 3. Recommendation (needs owner and safeguarding lead review)

1. Do not add a blanket adult-only rule; the support and workload content serves juniors well.
2. Decide the policy first, then make all three layers agree. Today they contradict each other and the public copy.
3. Treat the mood and readiness check-in as the sensitive sub-feature. Recommended default: keep it for 14 to 17 with guardian consent and `share_readiness` off by default; hide it for under 14 until a safeguarding lead approves. This is a recommendation, not a decision.
4. Either update the public sentence or the sidebar and API so the sentence is true. Do not leave both.
5. Run a safeguarding review of the sharing path (coach and guardian visibility) before any junior expansion.

## 4. Adjacent finding

Menu items marked `adult: true` (Fee Offset, Charity, Scratch Cards, Raffle, Travel, Sponsor a Kid, Community Pot, Finance) are hidden from juniors only in the menu. Their routes and actions (`donateToCharity`, `applyFeeOffset` and similar) use `requireUser()` with no age check found. A junior who knows the URL reaches them. Whether that is acceptable (payments are gated behind `clubPaymentsEnabled()`) needs the same review.

## 5. Proposed enforcement shape (not implemented)

A single `juniorEligibility(feature, ageInfo)` helper read by the menu, hubs, route guards and APIs, with one table of features and minimum ages. A regression test asserts the nav, hubs, native tabs and API all agree per feature. No change to the lock flags.

## 6. Owner decisions required

- The policy per sub-feature above.
- Which statement of the public copy is correct.
- Whether `adult: true` routes need server-side age checks.
- Who is the named safeguarding reviewer.

Existing references: `docs/safeguarding/childrens-risk-assessment.md`, `docs/safeguarding/community-safeguarding-policy.md`. The 04B document already lists "Juniors and Wellness" as an open owner question.
