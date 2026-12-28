# Junior access review (Phase 4.1)

**Confirmed discrepancy: hidden navigation is the only thing keeping a consented junior out of Wellness and Coach AI. Reported for a separate safeguarding correction. Nothing was enabled, disabled or changed here.**

## Evidence
- Navigation: `lib/nav/hubs.ts` sets `hideForJunior: true` for Wellness and Community; `menu.ts` `canSee` hides adult-only links and Wellness links are `for: ['player']`.
- Pages: `app/(dashboard)/wellness/**/page.tsx` (e.g. `wellness/page.tsx` line 13) call only `requireUser()`. `app/(dashboard)/companion/page.tsx` calls only `requireUser()`. No junior check.
- APIs: `app/api/wellness/{readiness,recovery,fitness}/route.ts` and `app/api/ai/companion/route.ts` call `refuseIfLocked(user.id)`. That refuses only a **locked** account (no parent consent, consent withdrawn, no date of birth), and only when `UNDER_18_LOCK_ENABLED=true`. A junior with parent consent is unlocked and passes.
- The database function `get_consented_readiness` does exclude juniors from coach sharing (`is_junior`), so coach-side sharing is protected; the junior's own use of the pages and APIs is not.

## Consequence
A consented junior who types `/wellness` or `/companion`, or calls the APIs, is served. The lock policy text lists Wellness as locked only while consent is missing, so the intended rule for consented juniors needs a product and safeguarding decision. The nav rule says "Wellness is never shown on an under-18 account".

## Recommended separate correction
Decide the intended rule, then enforce it server-side: a shared guard using `getAudience(userId).junior` on the Wellness pages and APIs (and Coach AI if juniors are excluded), returning 403 or redirect. Add a real-Postgres or route test with a synthetic consented junior. Feature flags `UNDER_18_LOCK_ENABLED`, `COMMUNITY_*` are not changed.

Home now hides the check-in row for juniors, which is presentation only.
