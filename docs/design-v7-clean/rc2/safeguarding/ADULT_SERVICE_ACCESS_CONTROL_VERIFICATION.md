# Adult-only service access control (RC2-B, brief section 14)

Status: **Implemented and verified by unit tests with mocked data access. Not verified in an authenticated session against a real database.** No new age rule was added to any feature that was not already designated adult-only.

## Rule

`src/lib/safeguarding/adult-services.ts` (pure) and `adult-services-server.ts` (lookup). A person is refused if the existing account-lock logic says they are a junior (a club's junior mark wins, otherwise date of birth under 18), or if no date of birth is on record and no club has marked them adult (fail closed). The lookup runs whether or not `UNDER_18_LOCK_ENABLED` is on, and the flag is unchanged. A lookup error is a refusal. Adults are unaffected.

Open question 1 below concerns the fail-closed case.

## Inventory of every `adult: true` designation

Sources: web menu (`src/lib/nav/menu.ts`, including the Community link lists), phone menu (`expo/lib/menu.ts`) and phone pillars (`expo/lib/pillars.ts`). A test fails if any adult-designated link is missing from the registry.

| Service | Kind | Server enforcement | Where |
|---|---|---|---|
| Charity | commercial | Added RC2-B | page; `donateToCharity` |
| Fee Offset | commercial | Added RC2-B | page; `applyFeeOffset` |
| Community Pot | commercial | Added RC2-B | page; `contributeToPot`, `voteOnProposal` |
| Sponsor a Kid | commercial | Added RC2-B | page; `createSponsorship` |
| Raffle | commercial | Existing action check, page added RC2-B | `buyTickets` (`is_adult_player`); page |
| Scratch Cards | commercial | Existing | reveal service and `/api/scratch-cards/reveal`; paid cards switched off |
| Small-group sessions | commercial | Existing | `startCheckout`: a junior never pays. The session list stays readable so a parent can book |
| Deals and Store (phone) | commercial | Added RC2-B | `GET` and `POST /api/awin/deals` (route also dark until `AWIN_DEALS_ENABLED`) |
| Finance | club record | Added RC2-B, page only | The finance actions are shared with club administration and rely on row-level security |
| Transfer Window | membership | **Not enforced: owner decision** | A move between clubs, not a payment |
| Travel | membership | **Not enforced: owner decision** | Logs miles, earns Scores |
| Points Table, Clubhouse | club page | **Not enforced: owner decision** | Read-only |
| Community Feed, Net Challenges, Find a Coach, Looking for players | community | **Not enforced here** | Governed by existing Community age and consent controls, unchanged |

Also found, not designated adult: auction `placeBid` already checks `is_adult_player`; Daily Spin likewise.

## Admin role checks (lead's finding)

The six charity admin actions (`adminAddCharity`, `adminToggleCharity`, `adminUpdateCharitySettings`, `adminGetPendingDonations`, `adminProcessDonationBatch`, `adminGetDonationBatches`) checked sign-in only; row-level security was the only barrier. They now require a club admin of that club (or SHIFTUP staff) on the server, through the existing `isClubAdmin` and `isStaffAdmin`. A charity id is resolved to its club first. A junior is never a club admin, so is refused. **Not changed:** the equivalent admin actions in Fee Offset, Raffles, Sponsor, Community Pot and Scratch Cards, which show the same pattern. Recommend the same fix as a follow-up (documented as Requires owner action).

## Cases covered by `rc2.adult-services.test.ts`

| Case | Result |
|---|---|
| Eligible adult, each of five actions | Reaches the transaction |
| Junior (club mark or date of birth) | Refused, no database call |
| Unknown age | Refused |
| Age lookup fails | Refused |
| Adult marked by club with no date of birth | Allowed |
| Deals API: unauthenticated 401, junior 403, adult 200 | Pass |
| Charity admin actions: club admin allowed; non-admin member refused with no database call; unauthenticated refused | Pass |
| Inventory complete against all menu designations | Pass |
| Direct page route | Static check that each page calls the check (not rendered) |

## Not verified

Rendering of the notice, any real account, real club admin records, whether a junior with a stale session reaches a page before the check runs (the check runs on each request, not cached), accessibility of the notice.

## Open questions

1. Adults with no date of birth on record and no club adult mark are now refused until they add one (the dashboard already prompts for it). Confirm this is wanted, or accept junior-only denial.
2. Transfer Window, Travel, Points Table, Clubhouse: adult-only, or open to juniors?
3. Should the Community items stay under the Community controls only?
