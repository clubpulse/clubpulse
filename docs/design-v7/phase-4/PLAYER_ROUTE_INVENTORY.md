# Player route inventory

Generated from the file system (`src/app`) on branch `design/shiftup-v7-phase-4-audit`. 138 page routes found. Nothing was changed. "Redirects" means the page source contains a `redirect()` call, which may be conditional (membership, flag, role). "Not found" means it can call `notFound()`. Flag column lists launch flags named in the page source. Junior column is whether the source mentions junior or under-18 handling; it is a source marker, not proof of access. Real availability for a given account depends on role, age band, launch flags and parked-path rules in `src/lib/nav/menu.ts` and `src/proxy.ts`, which are summarised below the table.

| Area | Route | Source | Lines | Redirects | Not found | Flags in source | Junior handling |
|---|---|---|---|---|---|---|---|
| Academy | `/academy` | `src/app/(dashboard)/academy/page.tsx` | 16 |  | yes |  | yes |
| Academy | `/academy/certificate/[track]` | `src/app/(dashboard)/academy/certificate/[track]/page.tsx` | 40 |  | yes |  | yes |
| Academy | `/academy/coach` | `src/app/(dashboard)/academy/coach/page.tsx` | 17 |  |  |  | yes |
| Academy | `/academy/iq` | `src/app/(dashboard)/academy/iq/page.tsx` | 25 |  |  |  | yes |
| Academy | `/academy/iq/[id]` | `src/app/(dashboard)/academy/iq/[id]/page.tsx` | 26 |  | yes |  | yes |
| Academy | `/academy/juniors/[id]` | `src/app/(dashboard)/academy/juniors/[id]/page.tsx` | 39 |  | yes |  | yes |
| Academy | `/academy/lesson/[id]` | `src/app/(dashboard)/academy/lesson/[id]/page.tsx` | 53 |  | yes |  | yes |
| Academy | `/academy/lesson/[id]/done` | `src/app/(dashboard)/academy/lesson/[id]/done/page.tsx` | 73 |  | yes |  | yes |
| Academy | `/academy/lesson/[id]/film` | `src/app/(dashboard)/academy/lesson/[id]/film/page.tsx` | 34 |  | yes |  | yes |
| Academy | `/academy/lesson/[id]/practical` | `src/app/(dashboard)/academy/lesson/[id]/practical/page.tsx` | 25 |  | yes |  | yes |
| Academy | `/academy/lesson/[id]/theory` | `src/app/(dashboard)/academy/lesson/[id]/theory/page.tsx` | 23 |  | yes |  | yes |
| Academy | `/academy/lessons/[id]` | `src/app/(dashboard)/academy/lessons/[id]/page.tsx` | 80 |  | yes |  | yes |
| Academy | `/academy/level/[level]` | `src/app/(dashboard)/academy/level/[level]/page.tsx` | 59 |  | yes |  | yes |
| Academy | `/academy/level/[level]/[track]` | `src/app/(dashboard)/academy/level/[level]/[track]/page.tsx` | 52 | yes | yes |  | yes |
| Academy | `/academy/pathways` | `src/app/(dashboard)/academy/pathways/page.tsx` | 27 |  |  |  | yes |
| Academy | `/academy/pathways/[key]` | `src/app/(dashboard)/academy/pathways/[key]/page.tsx` | 33 |  | yes |  | yes |
| Academy | `/academy/plan` | `src/app/(dashboard)/academy/plan/page.tsx` | 140 |  |  |  | yes |
| Academy | `/academy/play` | `src/app/(dashboard)/academy/play/page.tsx` | 30 |  |  |  | yes |
| Academy | `/academy/play/[game]` | `src/app/(dashboard)/academy/play/[game]/page.tsx` | 25 |  | yes |  | yes |
| Academy | `/academy/progress` | `src/app/(dashboard)/academy/progress/page.tsx` | 73 |  |  |  | yes |
| Academy | `/academy/tracks/[track]` | `src/app/(dashboard)/academy/tracks/[track]/page.tsx` | 34 |  | yes |  | yes |
| Academy | `/games` | `src/app/(dashboard)/games/page.tsx` | 20 |  |  |  | yes |
| Academy | `/qualifications` | `src/app/(dashboard)/qualifications/page.tsx` | 160 |  |  |  | yes |
| Admin (out of scope) | `/admin-query` | `src/app/(dashboard)/admin-query/page.tsx` | 279 |  |  |  | yes |
| Analysis | `/analyse` | `src/app/analyse/page.tsx` | 60 |  |  |  | yes |
| Analysis | `/analyse/replay` | `src/app/analyse/replay/page.tsx` | 7 | yes |  |  | yes |
| Analysis | `/coaching-history` | `src/app/(dashboard)/coaching-history/page.tsx` | 101 | yes |  |  | yes |
| Analysis | `/development` | `src/app/(dashboard)/development/page.tsx` | 180 | yes |  |  | yes |
| Analysis | `/form-guide` | `src/app/(dashboard)/form-guide/page.tsx` | 43 |  |  |  | yes |
| Analysis | `/highlights` | `src/app/(dashboard)/highlights/page.tsx` | 76 |  |  |  | yes |
| Analysis | `/highlights/sessions` | `src/app/(dashboard)/highlights/sessions/page.tsx` | 61 |  |  |  | yes |
| Analysis | `/log-performance` | `src/app/(dashboard)/log-performance/page.tsx` | 50 |  |  |  | yes |
| Analysis | `/mentor-match` | `src/app/(dashboard)/mentor-match/page.tsx` | 342 |  |  |  | yes |
| Analysis | `/net-lab-contest` | `src/app/(dashboard)/net-lab-contest/page.tsx` | 24 |  | yes | NEXT_PUBLIC_NETLAB_CONTEST_ENABLED, netLabContestEnabled | yes |
| Analysis | `/net-lab-replay/[ballId]` | `src/app/net-lab-replay/[ballId]/page.tsx` | 36 |  | yes |  | yes |
| Analysis | `/opposition-intel` | `src/app/(dashboard)/opposition-intel/page.tsx` | 393 |  |  |  | yes |
| Analysis | `/player-report` | `src/app/(dashboard)/player-report/page.tsx` | 212 |  |  |  | yes |
| Analysis | `/sessions` | `src/app/(dashboard)/sessions/page.tsx` | 7 | yes |  |  |  |
| Analysis | `/sessions/[id]` | `src/app/(dashboard)/sessions/[id]/page.tsx` | 40 |  | yes |  | yes |
| Club (out of scope) | `/club-admin` | `src/app/(dashboard)/club-admin/page.tsx` | 10 |  |  |  | yes |
| Club (out of scope) | `/club-alumni` | `src/app/(dashboard)/club-alumni/page.tsx` | 44 | yes |  |  | yes |
| Club (out of scope) | `/club-bible` | `src/app/(dashboard)/club-bible/page.tsx` | 189 |  |  |  | yes |
| Club (out of scope) | `/club/dashboard` | `src/app/(dashboard)/club/dashboard/page.tsx` | 25 |  | yes | clubDashboardEnabled | yes |
| Club (out of scope) | `/clubhouse` | `src/app/(dashboard)/clubhouse/page.tsx` | 37 |  |  |  | yes |
| Coach AI | `/companion` | `src/app/(dashboard)/companion/page.tsx` | 24 |  |  |  | yes |
| Coach discovery and bookings | `/coaches/[id]` | `src/app/(dashboard)/coaches/[id]/page.tsx` | 40 |  | yes |  | yes |
| Coach discovery and bookings | `/coaching` | `src/app/(dashboard)/coaching/page.tsx` | 242 |  |  |  | yes |
| Coach discovery and bookings | `/coaching/rate/[id]` | `src/app/(dashboard)/coaching/rate/[id]/page.tsx` | 35 |  | yes |  | yes |
| Coach discovery and bookings | `/small-group` | `src/app/(dashboard)/small-group/page.tsx` | 26 |  |  |  | yes |
| Coach role (out of scope) | `/coach` | `src/app/(dashboard)/coach/page.tsx` | 10 |  |  |  | yes |
| Coach role (out of scope) | `/coach/payouts` | `src/app/(dashboard)/coach/payouts/page.tsx` | 21 | yes |  |  | yes |
| Community | `/community` | `src/app/(dashboard)/community/page.tsx` | 17 |  |  |  | yes |
| Community | `/community-pot` | `src/app/(dashboard)/community-pot/page.tsx` | 197 |  |  |  | yes |
| Community | `/community/challenges` | `src/app/(dashboard)/community/challenges/page.tsx` | 15 |  |  | communityOpen | yes |
| Community | `/community/clubs` | `src/app/(dashboard)/community/clubs/page.tsx` | 80 |  |  | communityOpen | yes |
| Community | `/community/clubs/[clubId]` | `src/app/(dashboard)/community/clubs/[clubId]/page.tsx` | 35 |  |  | communityOpen | yes |
| Community | `/community/connections` | `src/app/(dashboard)/community/connections/page.tsx` | 7 | yes |  |  | yes |
| Community | `/community/fantasy` | `src/app/(dashboard)/community/fantasy/page.tsx` | 16 | yes |  |  | yes |
| Community | `/community/feed` | `src/app/(dashboard)/community/feed/page.tsx` | 22 |  |  | communityOpen | yes |
| Community | `/community/match` | `src/app/(dashboard)/community/match/page.tsx` | 10 | yes |  |  | yes |
| Community | `/community/messages/[id]` | `src/app/(dashboard)/community/messages/[id]/page.tsx` | 30 |  |  | communityOpen | yes |
| Community | `/community/near` | `src/app/(dashboard)/community/near/page.tsx` | 45 |  |  | communityOpen | yes |
| Community | `/community/notifications` | `src/app/(dashboard)/community/notifications/page.tsx` | 21 |  |  | communityOpen | yes |
| Community | `/community/partnerships` | `src/app/(dashboard)/community/partnerships/page.tsx` | 29 |  |  | communityOpen | yes |
| Community | `/community/people/[userId]` | `src/app/(dashboard)/community/people/[userId]/page.tsx` | 57 |  |  | communityOpen | yes |
| Community | `/community/profile` | `src/app/(dashboard)/community/profile/page.tsx` | 31 |  |  | communityOpen | yes |
| Community | `/community/shortages` | `src/app/(dashboard)/community/shortages/page.tsx` | 41 |  |  | communityOpen | yes |
| Home | `/dashboard` | `src/app/(dashboard)/dashboard/page.tsx` | 167 | yes |  |  | yes |
| Other | `/auction` | `src/app/(dashboard)/auction/page.tsx` | 196 |  |  |  | yes |
| Other | `/availability` | `src/app/(dashboard)/availability/page.tsx` | 102 |  |  |  | yes |
| Other | `/badge/[key]` | `src/app/badge/[key]/page.tsx` | 53 |  | yes |  | yes |
| Other | `/charity` | `src/app/(dashboard)/charity/page.tsx` | 52 |  |  |  | yes |
| Other | `/curse-the-pitch` | `src/app/(dashboard)/curse-the-pitch/page.tsx` | 239 |  |  |  | yes |
| Other | `/documents` | `src/app/(dashboard)/documents/page.tsx` | 296 |  |  |  | yes |
| Other | `/dressing-room` | `src/app/(dashboard)/dressing-room/page.tsx` | 52 |  |  |  | yes |
| Other | `/fee-offset` | `src/app/(dashboard)/fee-offset/page.tsx` | 187 |  |  |  | yes |
| Other | `/finance` | `src/app/(dashboard)/finance/page.tsx` | 153 |  |  |  | yes |
| Other | `/gut-feeling` | `src/app/(dashboard)/gut-feeling/page.tsx` | 193 |  |  |  | yes |
| Other | `/hall-of-infamy` | `src/app/(dashboard)/hall-of-infamy/page.tsx` | 107 |  |  |  | yes |
| Other | `/kit-discounts` | `src/app/(dashboard)/kit-discounts/page.tsx` | 75 |  |  |  | yes |
| Other | `/leaderboard` | `src/app/(dashboard)/leaderboard/page.tsx` | 146 |  |  |  | yes |
| Other | `/live/[token]` | `src/app/live/[token]/page.tsx` | 124 |  |  |  | yes |
| Other | `/match-day` | `src/app/(dashboard)/match-day/page.tsx` | 163 |  |  |  | yes |
| Other | `/merchant-wallet` | `src/app/(dashboard)/merchant-wallet/page.tsx` | 380 |  |  |  | yes |
| Other | `/noticeboard` | `src/app/(dashboard)/noticeboard/page.tsx` | 99 | yes |  |  | yes |
| Other | `/plan` | `src/app/(dashboard)/plan/page.tsx` | 71 |  |  |  | yes |
| Other | `/points` | `src/app/(dashboard)/points/page.tsx` | 37 |  |  |  | yes |
| Other | `/pulse-score` | `src/app/(dashboard)/pulse-score/page.tsx` | 248 |  |  |  | yes |
| Other | `/raffle` | `src/app/(dashboard)/raffle/page.tsx` | 124 |  |  |  | yes |
| Other | `/rivalry/[opponentId]` | `src/app/(dashboard)/rivalry/[opponentId]/page.tsx` | 100 |  |  |  | yes |
| Other | `/school` | `src/app/(dashboard)/school/page.tsx` | 177 | yes |  |  | yes |
| Other | `/scorecard` | `src/app/(dashboard)/scorecard/page.tsx` | 59 |  |  |  | yes |
| Other | `/scout/[token]` | `src/app/scout/[token]/page.tsx` | 190 |  |  |  | yes |
| Other | `/season-wrap` | `src/app/(dashboard)/season-wrap/page.tsx` | 62 |  |  |  | yes |
| Other | `/sponsor-a-kid` | `src/app/(dashboard)/sponsor-a-kid/page.tsx` | 119 |  |  |  | yes |
| Other | `/team-selection` | `src/app/(dashboard)/team-selection/page.tsx` | 36 | yes |  |  | yes |
| Other | `/technique` | `src/app/(dashboard)/technique/page.tsx` | 10 |  |  |  | yes |
| Other | `/transfer-window` | `src/app/(dashboard)/transfer-window/page.tsx` | 84 |  |  |  | yes |
| Other | `/travel` | `src/app/(dashboard)/travel/page.tsx` | 230 |  |  |  | yes |
| Other | `/volunteer` | `src/app/(dashboard)/volunteer/page.tsx` | 10 |  |  |  | yes |
| Other | `/waitlist-status` | `src/app/(dashboard)/waitlist-status/page.tsx` | 161 |  |  |  | yes |
| Other | `/waitlist/[clubId]` | `src/app/waitlist/[clubId]/page.tsx` | 191 |  |  |  | yes |
| Parent role (out of scope) | `/parent` | `src/app/(dashboard)/parent/page.tsx` | 10 |  |  |  | yes |
| Parent role (out of scope) | `/parent/calendar` | `src/app/(dashboard)/parent/calendar/page.tsx` | 37 |  |  |  | yes |
| Parent role (out of scope) | `/parent/community` | `src/app/(dashboard)/parent/community/page.tsx` | 93 |  |  | communityOpen | yes |
| Parent role (out of scope) | `/parent/community/contact/[requestId]` | `src/app/(dashboard)/parent/community/contact/[requestId]/page.tsx` | 35 |  |  | communityOpen | yes |
| Parent role (out of scope) | `/parent/concern` | `src/app/(dashboard)/parent/concern/page.tsx` | 24 |  |  |  | yes |
| Parent role (out of scope) | `/parent/juniors` | `src/app/(dashboard)/parent/juniors/page.tsx` | 26 |  |  |  | yes |
| Parent role (out of scope) | `/parent/juniors/[childId]` | `src/app/(dashboard)/parent/juniors/[childId]/page.tsx` | 40 |  | yes |  | yes |
| Parent role (out of scope) | `/parent/juniors/new` | `src/app/(dashboard)/parent/juniors/new/page.tsx` | 19 |  |  |  | yes |
| Parent role (out of scope) | `/parent/messages` | `src/app/(dashboard)/parent/messages/page.tsx` | 29 |  |  |  | yes |
| Parent role (out of scope) | `/parent/progress` | `src/app/(dashboard)/parent/progress/page.tsx` | 56 |  |  |  | yes |
| Parent role (out of scope) | `/parent/safety` | `src/app/(dashboard)/parent/safety/page.tsx` | 39 |  |  |  | yes |
| Profile and settings | `/account/guardian-consent` | `src/app/account/guardian-consent/page.tsx` | 90 |  |  |  | yes |
| Profile and settings | `/cricket-cv` | `src/app/(dashboard)/cricket-cv/page.tsx` | 73 |  |  |  | yes |
| Profile and settings | `/cv/[slug]` | `src/app/cv/[slug]/page.tsx` | 169 |  |  |  | yes |
| Profile and settings | `/onboarding` | `src/app/onboarding/page.tsx` | 17 | yes |  |  | yes |
| Profile and settings | `/profile` | `src/app/(dashboard)/profile/page.tsx` | 64 |  |  |  | yes |
| Profile and settings | `/profile/edit` | `src/app/(dashboard)/profile/edit/page.tsx` | 21 | yes |  |  | yes |
| Scores and wallet | `/gift-cards` | `src/app/(dashboard)/gift-cards/page.tsx` | 332 |  |  |  | yes |
| Scores and wallet | `/launch-scores` | `src/app/(dashboard)/launch-scores/page.tsx` | 17 |  |  | isParked | yes |
| Scores and wallet | `/marketplace` | `src/app/(dashboard)/marketplace/page.tsx` | 19 |  |  |  | yes |
| Scores and wallet | `/marketplace/[rewardId]` | `src/app/(dashboard)/marketplace/[rewardId]/page.tsx` | 32 |  | yes |  | yes |
| Scores and wallet | `/play` | `src/app/(dashboard)/play/page.tsx` | 20 |  |  |  | yes |
| Scores and wallet | `/player` | `src/app/(dashboard)/player/page.tsx` | 10 |  |  |  | yes |
| Scores and wallet | `/players/academy` | `src/app/players/academy/page.tsx` | 38 |  |  |  | yes |
| Scores and wallet | `/players/analysis` | `src/app/players/analysis/page.tsx` | 40 |  |  |  | yes |
| Scores and wallet | `/players/community` | `src/app/players/community/page.tsx` | 42 |  |  |  | yes |
| Scores and wallet | `/players/wellness` | `src/app/players/wellness/page.tsx` | 40 |  |  |  | yes |
| Scores and wallet | `/scores-pay` | `src/app/(dashboard)/scores-pay/page.tsx` | 265 |  |  |  | yes |
| Scores and wallet | `/scratch-cards` | `src/app/(dashboard)/scratch-cards/page.tsx` | 130 |  |  |  | yes |
| Wellness | `/wellness` | `src/app/(dashboard)/wellness/page.tsx` | 29 |  |  |  |  |
| Wellness | `/wellness/fitness` | `src/app/(dashboard)/wellness/fitness/page.tsx` | 34 |  |  |  | yes |
| Wellness | `/wellness/recovery` | `src/app/(dashboard)/wellness/recovery/page.tsx` | 75 |  |  |  | yes |
| Wellness | `/wellness/routine` | `src/app/(dashboard)/wellness/routine/page.tsx` | 20 |  |  |  | yes |
| Wellness | `/wellness/skills` | `src/app/(dashboard)/wellness/skills/page.tsx` | 24 |  |  |  | yes |
| Wellness | `/wellness/skills/[skillId]` | `src/app/(dashboard)/wellness/skills/[skillId]/page.tsx` | 26 |  | yes |  | yes |
| Wellness | `/wellness/support` | `src/app/(dashboard)/wellness/support/page.tsx` | 34 |  |  |  | yes |

## Availability rules that sit outside the pages

- **Parked paths** (`isParkedPath` in `src/lib/nav/menu.ts`): `proxy.ts` redirects these to `/dashboard`. Fixtures pages (`/match-day`, `/availability`, `/team-selection`, `/season-wrap`, `/gut-feeling`) are parked unless `NEXT_PUBLIC_FIXTURES_ENABLED` is on; finance pages unless `CLUB_PAYMENTS_ENABLED`; volunteers and raffles are parked; paid scratch cards are held pending a Gambling Act review.
- **Community** is closed unless `COMMUNITY_ENABLED=true` (`communityOpen`). Under-18s see `JuniorHold` unless `COMMUNITY_JUNIORS_ENABLED=true`. Private messages involving under-18s need `COMMUNITY_JUNIOR_DMS=true` as well. Flags were not changed.
- **Under-18 lock**: `DashboardShell` calls `accountLockFor` before the app-view branch and shows `LockedAccount` when consent or date of birth is missing. API routes call `refuseIfLocked`.
- **Wellness and Community tabs** are hidden for juniors in `lib/nav/hubs.ts` and `expo/lib/hubs.ts` (`hideForJunior`). The web wellness pages themselves are not hidden by the page; they rely on the nav and the lock. See ISSUE_REGISTER.
- **Redirecting routes seen in source**: `/sessions` to `/coaching-history`; `/analyse/replay` to `/analyse?view=3d`; `/community/connections` to partnerships; `/community/match` to partnerships; `/community/fantasy` to `/community` when not launched; `/academy/level/[level]/[track]` to the level page while the level is coming soon; several Academy pages redirect when there is no membership.
- **No `/settings` or `/wallet` page exists.** Profile is `/profile` and `/profile/edit`; the wallet is shown on `/launch-scores`; `/wallet` appears in the proxy protected-path list only.
- **Notifications** live at `/community/notifications`, so they are unavailable while Community is closed.
- **Authenticated pages without an `h1` in the page file** (the heading may come from a shared component, which was checked for the main ones): `/community`, `/community/feed`, `/community/notifications`, `/marketplace`, `/profile`, `/launch-scores`, `/companion`, `/academy`, `/onboarding`. `WellnessFrame`, `PillarPageView` and `SessionReportView` do render an `h1`; `LaunchScoresView`, `ChatWindow` and `AcademyHome` do not contain one in their own file. These need confirming in a rendered page (see ACCESSIBILITY_AUDIT).
