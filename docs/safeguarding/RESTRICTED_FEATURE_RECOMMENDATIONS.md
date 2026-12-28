# Restricted-feature recommendations

Policy: under-18 accounts must not access Wellness or Coach AI, regardless of parental consent. Unknown age fails closed. This change makes sure nothing RECOMMENDS those features to an account that cannot use them.

Filtering only. No earning amount, conversion rate, redemption rule, cap, threshold or payment logic changed. Nothing already earned is removed. Nothing is paid for an activity that was not on offer.

## Findings and corrections

| Surface | Problem | Correction | Where |
|---|---|---|---|
| Scores weekly challenge "Do your wellbeing check-in" | Offered, and claimable, for any club member | Left out of the list for ineligible accounts; a claim for it is refused before any award | `lib/actions/scores-engine.ts` `challengesFor`, `claimChallenge` |
| Native rewards tasks (Ask Coach AI, Coach AI on 3 / 8 days, practice plan, Warm-Up, Mind Nets) | Drawn for everyone | Removed from the daily, weekly and monthly pools before the draw when Wellness and Coach AI are not open to the account (fail closed) | `lib/mobile/rewards-logic.ts` `openGoals`, fact `adultFeatures` loaded in `lib/mobile/rewards.ts` |
| Home Scores card copy "Check in or finish a lesson" | Ambiguous: the daily Scores check-in is a different thing from the Wellness check-in | Reworded to "Do your daily Scores check-in or finish a lesson ..." for everyone | `lib/home/cards.ts` |
| AI earning nudges | The prompt lists Coach AI as an earning path with link /companion, and the model's reply was returned unchecked | Eligibility is enforced in code: the model's reply is filtered to an allowlist of paths that are open to this account; fallbacks are filtered the same way. The prompt text is unchanged | `lib/ai/earning-paths.ts`, `app/api/ai/earning-nudges/route.ts` |

Shared rule: `lib/safeguarding/restricted-recommendations.ts` (restricted routes: /wellness, /wellbeing, /companion, /warmup and the native /(tabs)/wellness and /(tabs)/companion). Eligibility is the existing `adultFeatureAccess` / `adultFeatureDecision`, unchanged.

## Native change
Server side for the rewards facts and pools the native app reads. One string in the native app changed: the Home Scores fallback card in `expo/lib/homeCardDefaults.ts` carries the same copy as the server and the parity test (`expo.home-parity.test.ts`) requires them to match. No native visual, module, SDK, runtime or build change.

The link-inventory snapshot gained `lib/ai/earning-paths.ts`: it is the allowlist that filters the Coach AI path out, reviewed as guarded.

## Behaviour by account

| Account | Wellbeing challenge | Coach AI and Warm-Up tasks | AI nudge to /companion |
|---|---|---|---|
| Adult, date of birth known | Offered | Offered | Allowed |
| Under 18 (consented or not, club-marked or by date of birth) | Hidden, claim refused | Not drawn | Removed |
| Unknown date of birth (even if club shows adult) | Hidden, claim refused | Not drawn | Removed |
| Feature unavailable (parked page) | Unchanged for challenges | Unchanged | Removed (nudges only) |

## Decisions and limits (owner)
- **Full-house bonus:** it still requires every defined challenge to be claimed, so an account that cannot be offered the wellbeing challenge cannot reach it. Changing the threshold would change reward logic, so it was left. Decide whether the bonus should apply to the challenges available to the account.
- **Unclaimed completed tasks:** if a restricted task had been completed but not claimed before the change, it is no longer on offer to an ineligible account and cannot be claimed. Ledger entries already paid are untouched.
- **Entitlement:** recommendations are filtered by age eligibility and, for nudges, by parked-page availability. Paid-plan entitlement to Coach AI is still enforced by Coach AI itself; it is not duplicated here.
- **Parked features:** for the weekly challenges and native tasks, parked-page status was NOT applied, because that would have hidden challenges that are shown today (availability, Gut Feeling, Curse the Pitch). Separate decision.
- **Badges:** achievement badges for Coach AI or Warm-Up are earned history, not recommendations, and are unchanged.
- **AI prompt:** unchanged, as instructed. It still describes Coach AI as an earning path; the code filter makes that harmless. Updating the prompt text is a separate, approved-prompt change.

## Tests
`src/__tests__/safeguarding.recommendations.test.ts`: adult, consented junior, independent junior, unknown age and unknown-age club adult; restricted-route detection; challenge list and claim ordering; native pools (restricted tasks gone, everything else identical); nudge allowlist; source guards that the route applies the filter and the prompt is unchanged; Home copy.

Not verified on a physical phone, Firefox, WebKit or a screen reader.

## Proposed commercial decision (NOT implemented): eligibility-adjusted full-house bonus

Today the full-house bonus needs every weekly challenge claimed (`CHALLENGES.length`, currently 5). A junior or unknown-age account is never offered the wellbeing check-in, so it can reach at most 4 and can never earn the bonus.

Proposal for owner decision: the bonus is earned when every challenge **offered to that person** is claimed (4 for restricted accounts, 5 for eligible adults), with the bonus amount unchanged. No Scores are awarded for unavailable activities and none are removed.

Status: recorded only. No code change, no change to earning amounts, conversion or redemption. Needs owner approval as a commercial decision before implementation.

## Standing policy (unchanged)
Self-declared date of birth stays the baseline and unknown age stays fail-closed. No identity verification or onboarding change is introduced (see `AGE_ASSURANCE_SPECIFICATION.md`).
