# Authenticated end-to-end test matrix (Phase 11, Stream D)

Status: **matrix written; no authenticated end-to-end test was run.** Exact blocker and owner-run instructions are in sections 1 and 6. Expected results below are taken from the code at `3c780950` (cited by file) and are expectations, not observations. Nothing here was verified against a running authenticated app, a simulator, or production.

## 1. Can this environment run authenticated tests?

No. Findings, from the workspace:

| Need | Present | Note |
| --- | --- | --- |
| Postgres 16 | Yes (`service postgresql start`, port 5432) | Used by the Jest suite (`src/__tests__/*.postgres.test.ts`, `view-rls.postgres.test.ts`) against migrations applied to a scratch database. |
| Supabase Auth (GoTrue) | No | Sessions come from Supabase Auth through `src/lib/supabase/middleware.ts` (`updateSession`) and `request-auth.ts`. No local Auth service exists. |
| PostgREST | No | `createAdminClient()` and the server client use `supabase-js` over REST. Plain Postgres alone cannot answer them. |
| Supabase CLI / Docker | No | `docker` binary exists but there is no daemon (`unix:///var/run/docker.sock` missing). `supabase` CLI is not installed and `supabase start` needs Docker. |
| Local test accounts / seed | Partly | `scripts/seed-demo-club.ts` seeds a demo club but targets a Supabase project, so it must not be run against production. No local-only seeding path exists. |
| Outbound to a hosted non-production Supabase | Not available | Network is allowlisted; no project credentials are in the workspace and none were requested. |

What this means: the sign-in, role resolution (`user_roles`, `club_members`), parental-link, consent and lock logic cannot be exercised end to end here. The pure logic is covered by Jest (listed per row below). The dev-preview routes render components with synthetic fixtures and no data access, so they cover presentation states only.

Do not substitute production: no production data was read or mutated and none should be for this test run.

## 2. Roles and fixtures required (synthetic only)

Create these in a **non-production** Supabase project (or a local Supabase stack on the owner's iMac). Use synthetic names and `@example.invalid` addresses. No real junior record, photo or date of birth is to be used.

| Persona | How it is built | Key attributes |
| --- | --- | --- |
| A1 Adult player | `user_roles`: player; `club_members`: role player, `is_junior=false`, `is_active=true`; DOB over 18 | In Club X. |
| J1 Junior player, consent granted | DOB under 18; `club_members.is_junior=true`; verified parent link; latest `consent_records` `general_participation` = granted | Parent P1 linked and verified. |
| J2 Junior player, no parent | DOB under 18; no verified parent; no `guardian_consents` row | Locked reason `needs_parent` when lock flag is on. |
| J3 Junior player, consent withdrawn | As J1 then a `withdrawn` `general_participation` record | Locked reason `consent_withdrawn`. |
| J4 No date of birth | `profiles.date_of_birth` null; no club adult mark | Locked reason `needs_dob`. |
| C1 Coach with valid DBS | `coach_profiles` row; `dbs_checks` status `valid`, not expired | `coachAccess` = full. |
| C2 Coach without valid DBS | As C1 but no valid check | `coachAccess` = limited. |
| P1 Parent | `user_roles`: parent; `parent_child_links` to J1 (verified) | Also P2: a parent with a pending (unverified) link. |
| X1 Club admin | `club_members.role = club_admin` in Club X | Also X2: admin of Club Y (cross-club isolation). |
| S1 Signed out | none | Protected paths redirect. |
| PA Platform admin | listed in `src/lib/platform-admin.ts` mechanism | Out of scope unless the owner wants it. |

Flags to set and record per run (names only, values are the owner's): `UNDER_18_LOCK_ENABLED`, `COMMUNITY_ENABLED`, `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS`, `COMMUNITY_CROSSBAND_ENABLED`, `NEXT_PUBLIC_CLUB_TAB_ENABLED`, `NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED`, `NEXT_PUBLIC_VOLUNTEERS_ENABLED`, `NEXT_PUBLIC_FIXTURES_ENABLED`, `NEXT_PUBLIC_EXTRA_TABS_ENABLED`. Run the whole matrix twice: lock flag off (the repository default; production value unverified) and on.

## 3. Cross-role access matrix (expected, from code)

Legend: Y open, N refused or hidden, R redirected, L locked while `UNDER_18_LOCK_ENABLED=true`.

| Area | S1 | A1 | J1 | J2/J3/J4 | C1 | C2 | P1 | X1 | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/dashboard`, `/profile`, `/onboarding`, `/sessions`, `/marketplace`, `/companion`, `/wallet`, `/admin` | R to `/auth/sign-in?redirectTo=` | Y | Y | Y (L for gated actions) | Y | Y | Y | Y | `src/proxy.ts` PROTECTED_PATHS (login-only gate) |
| Parked paths (Fixtures, club payments, extra tabs) | R to `/dashboard` | R | R | R | R | R | R | R | `src/proxy.ts`, `isParkedPath`, `src/lib/flags.ts`; flags off unless exactly `true` |
| Role pages `/player` `/coach` `/parent` `/club-admin` | N | player page | player page | player page | coach page | coach page | parent page | admin page | `src/lib/nav/role-pages.ts` `holdsRole`; a junior is given the player role by `buildAudience` |
| Admin area `(admin)` | R | R to `/dashboard` | R | R | R | R | R | Y (first admin club) | `src/lib/auth/admin-page.ts` `requireClubAdminPage` |
| Menu: adult-only links | N | Y | hidden (`adult` links) | hidden | Y | Y | n/a | Y | `canSee` in `src/lib/nav/menu.ts` |
| Wellness menu entries | N | Y (`for: player`) | listed for player role unless marked adult | see policy note | coach: N unless also player | N | N | admin holding player role: Y | `menu.ts` lines for `wellness`; see safeguarding note below |
| Wellness API `/api/wellness/*` | 401 | Y | Y | 403 `locked` when flag on; otherwise Y | by role | by role | n/a | n/a | `refuseIfLocked` in `src/lib/account/lock.ts`; routes under `src/app/api/wellness/` |
| Analysis, Academy, Community, chat, Scores actions | 401 | Y | Y | 403 `locked` when flag on | Y | Y | Y | Y | `lock.ts` header comment; `refuseIfLocked`, `lockedAction` |
| `GET /api/juniors/:id` | 401 | 404 | 404 | 404 | 404 | 404 | Y only if linked parent | 404 | `getJuniorForParent` (`src/lib/mobile/club-data.ts`) |
| `POST /api/juniors` (register a child) | 401 | per `registerJunior` rules | n/a | n/a | n/a | n/a | Y (links caller as parent) | n/a | `src/app/api/juniors/route.ts` |
| `GET /api/club/children` | 401 | own links only | own links | own links | own links | own links | own children | all club children | `src/app/api/club/children/route.ts` |
| `POST /api/club/consent` (give or withdraw) | 401 | 404 | 404 | 404 | 404 | 404 | Y if `childAccess` = parent | 404 (admin may read history, not decide) | `src/app/api/club/consent/route.ts` lines 18, 47 |
| `/api/club/members` approve or remove | 401 | refused | refused | refused | refused | refused | refused | Y for own club | `isClubAdmin` in `src/lib/auth/admin.ts` |
| `/api/safeguarding/queue` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | Y own clubs only | `src/app/api/safeguarding/queue/route.ts` ("This is for club admins.") |
| `/api/safeguarding/report` | 401 | Y | Y | Y | Y | Y | Y | Y | route; any member may report; confirm in run |
| `/api/approvals/:id` | 401 | refused | refused | refused | refused | refused | refused | Y (`link:` and `coach:`); decline only for `join_club` | `src/app/api/approvals/[id]/route.ts` |
| `/api/coach/students` | 401 | empty or refused | n/a | n/a | Y: students with bookings | Y (limited) | n/a | n/a | route; `coachAccess` |
| Coach messaging a junior | n/a | n/a | n/a | n/a | allowed with booking | refused: DBS pending | n/a | n/a | `mayChat` in `src/lib/launch/rules.ts` |
| `/api/upload-consent` | 401 | roles and `consentId` | junior: `consentId` always null | same | roles | roles | n/a | n/a | `src/app/api/upload-consent/route.ts` line 13 comment |
| `/api/scores/cashout` | 401 | refused | refused | refused | refused | refused | refused | club admin only | `isClubAdmin` |

## 4. Scenario matrix

Each scenario names persona, steps, expected result, evidence to capture. Expected results are from code; "run" status is **not run** for all.

### 4.1 Adult player (A1)
| # | Scenario | Expected | Cited |
| --- | --- | --- | --- |
| A1-1 | Sign in, open `/dashboard?as=player` | Player Home; role cookie `cp_role` set; menu shows launch links only | `role-pages.ts` `homeRole`, `ROLE_COOKIE`; `flags.ts` `LAUNCH_HREFS` |
| A1-2 | Open each launch tab (Analysis, Academy, Wellness, Community) | Pages open; no parked link shown | `menu.ts`, `launch.nav.test.ts` |
| A1-3 | Navigate by URL to a parked path (`/match-day`) with flag off | Redirect to `/dashboard` | `proxy.ts` |
| A1-4 | Upload consent gate before first clip | Gate shows; one consent covers every surface | `upload-consent.ts`, `upload-consent.test.ts` |
| A1-5 | Scores: view wallet, open Redeem, gift cards, kit discounts, Scores Pay | Pages open; empty and error states render | `src/app/(dashboard)/launch-scores`, `gift-cards`, `kit-discounts`, `scores-pay`; commercial register for rate issues |
| A1-6 | Empty state: new account, no clips, no Scores | Empty notices, no errors | dev-preview equivalents |
| A1-7 | Unavailable: API failure on Home cards | Retry notice, not blank | `StateNotice`, native `home` fixtures |
| A1-8 | Profile: add date of birth | Saved state; failed confirmation must not read as success (known concern A2) | `functional concern register` A2 |

### 4.2 Junior player (J1 to J4)
| # | Scenario | Expected | Cited |
| --- | --- | --- | --- |
| J-1 | J1 signs in, lock flag on | Not locked; junior menu hides `adult` links | `lockStatus`, `canSee` |
| J-2 | J2 signs in, flag on | Locked, `needs_parent`, LOCK_MESSAGES text, no use of Analysis, Academy, Wellness, Community, chat, Scores | `lock.ts`, `account.lock-screen.test.ts` |
| J-3 | Parent withdraws consent while J1 is signed in | Next request is 403 `consent_withdrawn`; lock is not cached | `accountLockFor` comment "Not cached" |
| J-4 | Parent resumes | Opens again | `consentRecord` |
| J-5 | J4 has no DOB | Locked `needs_dob` until added; club-adult mark exempts | `lockStatus` |
| J-6 | J1 opens Wellness by URL (flag off and on) | **Policy question, see safeguarding decision document**: navigation visibility vs route and API enforcement differ; record exactly what happens | `menu.ts`, `wellness/*` routes, commercial register item 9 |
| J-7 | J1 opens Community | Behaviour per `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS`, `COMMUNITY_CROSSBAND_ENABLED`; no adult-child private messaging | `community.junior-approval.test.ts`, `community.feed.juniors.test.ts` |
| J-8 | J1 uploads a clip | Upload consent: junior never holds a usable `consentId` | `upload-consent/route.ts` |
| J-9 | Coach C2 (no DBS) messages J1 | Refused with DBS message | `mayChat` |
| J-10 | Child sees a parent's data | Never | `childAccess`, `getJuniorForParent` |

### 4.3 Coach (C1, C2)
| # | Scenario | Expected | Cited |
| --- | --- | --- | --- |
| C-1 | C1 opens Students, Sessions, Reviews, Payouts | Opens; wellness never shown for under-18s (copy on screen) | `coach/students` route; native `coaching` screens |
| C-2 | C2 opens the same | `limited` access; messaging juniors refused | `coachAccess`, `mayChat` |
| C-3 | Empty roster | "No students yet" notice | native and web empty states |
| C-4 | Coach tries `/admin/*` | Redirect to `/dashboard` | `requireClubAdminPage` |
| C-5 | Coach reads another coach's data by id | 404 or empty | `coaches/[id]` route; confirm in run |

### 4.4 Parent or guardian (P1, P2)
| # | Scenario | Expected | Cited |
| --- | --- | --- | --- |
| P-1 | Register a child | Child created, parent linked, club verifies link; pending shows as Pending | `registerJunior`, `verifyParentLink` |
| P-2 | P2 (pending link) opens child record | Not shown until verified | `getJuniorForParent` |
| P-3 | Give, pause, withdraw, resume consent | Recorded in `consent_records`; takes effect on next request | `club/consent`, `consentRecord` |
| P-4 | Parent opens another family's child by id | 404 | `getJuniorForParent` |
| P-5 | Report a concern | Goes to club safeguarding lead; admin queue only | `safeguarding/report`, `queue` |
| P-6 | Coach outreach approvals | Messages go to the parent, never the child | `community.junior-approval` |
| P-7 | No children linked | "No children linked yet" empty state | native `parent-controls` |

### 4.5 Club administrator (X1, X2)
| # | Scenario | Expected | Cited |
| --- | --- | --- | --- |
| X-1 | Open `/admin/club` | Opens for own first admin club | `requireClubAdminPage` |
| X-2 | Approve or remove a member of Club X | Succeeds | `club/members` |
| X-3 | Same call against a member of Club Y (X1 not admin of Y) | Refused | `isClubAdmin` |
| X-4 | Safeguarding queue | Own clubs only | `safeguarding/queue` lines 17 to 37 |
| X-5 | Approvals: parent link, coach, join request | Approve all; Decline only `join_club` | `approvals/[id]` |
| X-6 | Quick actions (Invite, Post a shift, Members) | Same permissions as before the restyle | native `club.tsx`; note "Post a shift" routes regardless of the volunteers flag (Stream B concern) |
| X-7 | Club cash-out | Admin only; 20 percent margin, not in public copy | `scores/cashout`, commercial register |
| X-8 | Club form failure (offline or 4xx) | Must show an error; currently silent in places (functional concern A1) | register A1 |

### 4.6 Signed out
| # | Scenario | Expected |
| --- | --- | --- |
| S-1 | Visit each protected path | Redirect to `/auth/sign-in` with `redirectTo` |
| S-2 | Sign in then return | Lands on the original path (`x-pathname` header, `requireUser`) |
| S-3 | `/dev-preview` | 404 in a production build (see production checklist) |
| S-4 | API without bearer | 401 |

## 5. State coverage required for every role

For each page family: populated, empty, loading, unavailable (feature or service off), error (4xx and network). Presentation of these is covered by the 150 dev-preview screens (see the accessibility report). Behaviour of each against real data is **not verified**.

## 6. Owner-run instructions (reproducible)

1. Use a non-production Supabase project, or `supabase start` on the iMac (needs Docker Desktop; large system dependency, owner decision). Never point at production.
2. Apply `supabase/migrations/*` in order to that project. Do not run `supabase db push` against production (see `supabase/MIGRATIONS.md`).
3. Create a local env file (name `.env.local`, git-ignored) with the project URL, anon key and service-role key for the **test** project. Never commit it and never paste keys into chat.
4. Set the flags listed in section 2 in the same file. Run once with `UNDER_18_LOCK_ENABLED` unset and once with `true`.
5. Create the personas in section 2 through the app's own sign-up, then insert the relationship rows with the SQL editor of the test project. Use `@example.invalid` addresses and synthetic names.
6. `npm run dev` (webpack if needed). Walk sections 3 and 4 in Chromium. Record a pass or fail for each row, with the response status for API rows (browser dev tools or `curl` with the test session token).
7. Repeat the junior and parent rows on the Expo app per `phase-11/native` guide once it exists.
8. Delete the test project data afterwards.

## 7. Existing automated coverage (pure logic, run in Jest)
`account.lock*.test.ts`, `guardian-consent.test.ts`, `community.junior-approval.test.ts`, `community.feed.juniors.test.ts`, `api.safeguarding-queue.test.ts`, `admin.child-link.test.ts`, `admin.verify-parent-dbs.test.ts`, `upload-consent.test.ts`, `nav.menu.test.ts`, `launch.nav.test.ts`, `role-pages.test.ts`, `view-rls.postgres.test.ts`. These test logic with mocks or a scratch database. They do not replace the authenticated run above.

## 8. Findings from reading the code (for owner decision, not changed)
- Junior Wellness: hidden or shown by menu rules, but the API route is guarded only by the lock (which is off unless `UNDER_18_LOCK_ENABLED=true`). See the safeguarding decision document.
- The proxy is a login-only gate; role and age checks live in layouts and routes, so each route needs its own check. Matrix rows in section 3 marked "confirm in run" are routes where the check was not visible from the first lines read.
