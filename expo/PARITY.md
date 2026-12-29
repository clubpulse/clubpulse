# Website and app: what matches, and what does not

Written 22 November 2026; launch sections updated 2 December 2026 (build 13). It says what is on the website, what the
app has, and what is behind a flag. Nothing in this file turns a flag on.

## The Expo flag

The app's Community screens are behind `EXPO_PUBLIC_COMMUNITY_ENABLED`. It is read when the app is
**built**, so changing it in Vercel does nothing for an installed app. Turning it on needs a new Expo
build (or an OTA update that includes the new value). Any change here needs a new build. It is now set to `true` in every `eas.json` build profile (owner approved, RC1). The website's Community must have passed the smoke test in
`COMMUNITY.md` and moderation must be staffed before a build is submitted; the website flag `COMMUNITY_ENABLED` is checked separately and its production value is unverified. The website flag is separate: `COMMUNITY_ENABLED` (Vercel).

## Launch tab bar (December 2026)

Web phone bar and app tab bar are the same five: **Home, Analysis, Academy, Wellness, Community**, for every role. Profile is at the
top of the screen, and the role name (Player, Coach, Parent, Club Admin) is shown at the top. No Club tab and no Fixtures tab: the
Club screens stay in the app and a club admin opens them from the Club Admin page (Clubhouse). Under-18s have no Community tab on
either side; the Community pages and API refuse them as well. Flags: `NEXT_PUBLIC_FIXTURES_ENABLED`, `NEXT_PUBLIC_CLUB_TAB_ENABLED`,
`NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED`, `NEXT_PUBLIC_UMPIRE_ENABLED`, `NEXT_PUBLIC_EXTRA_TABS_ENABLED` (web, all off) and
`EXPO_PUBLIC_CLUB_TAB_ENABLED` (app, off). See `src/lib/flags.ts`.

## Home at launch (build 13)

| | Website | App | Still different |
| --- | --- | --- | --- |
| Four cards per role | `getHomeCards`, titles from `HOME_CARD_TITLES` | Same cards from `GET /api/home/cards`: same titles, text and empty states | The app's buttons open its own screens or a web page in the app. "Report a concern" and "Child's week" open the app's Safeguarding screen: there is no in-app concern form yet |
| Role name at the top | Yes | Yes, Club Admin for the admin role, no club name | None |
| Locked under-18 | `LockedAccount`, flag `UNDER_18_LOCK_ENABLED` | Locked screen from `GET /api/account/lock`; never shown with the flag off | Sign out and Profile are the only open screens |
| Launch Scores | Flag `LAUNCH_SCORES_ENABLED` | "My score this week" follows the server card; the app never awards them | Scores beyond check-in, lesson and Feed post are not wired anywhere yet |
| Next fixture | Hidden | Hidden (`EXPO_PUBLIC_FIXTURES_ENABLED`, off); code kept | None |
| Steps and Streak | n/a | Today's Steps only, below the cards (phone only). The streak and shield are parked (`EXPO_PUBLIC_HOME_EXTRAS_ENABLED`) | Phone only |
| Rewards menu and Scorebook | Not on Home | Hidden with the other Home extras | None |
| Role switching | Role pages per role | Choose a role under Profile > View as; Home and the tabs follow it | The website's menu still combines a person's roles |
| Cards when the site lacks the route | n/a | Built on the phone from the same wording with nothing to show yet (checked by a test) | Real data only once the route is deployed |
| Tab Extras, Run Chase banner | Not on the website | Hidden (`EXPO_PUBLIC_TAB_EXTRAS_ENABLED`, `EXPO_PUBLIC_RUN_CHASE_ENABLED`) | None |
| Community wording | "Cricket people you train and play with." | Same, no club or match wording; Clubhouse and Points Table hidden with the Club tab | None |
| Cards with no data source | Coach: clips, wellness alerts, student messages show their empty state | Same | Real data not built yet |

## Pillar by pillar

| Pillar | On the website | In the app | Still different |
| --- | --- | --- | --- |
| Analysis | Video analysis, progress, Coach AI, Cricket CV | Same, plus recording | None to note |
| Community | Feed, Net Challenges, Partnerships, Find a Coach, Looking for players, Nets and Games, My Player Card, Club Pages, Notifications and Messages, Parent approvals, and My Juniors for a parent. The network stays behind `COMMUNITY_ENABLED` (production value unverified). My Juniors is live for a parent either way | The same list, behind `EXPO_PUBLIC_COMMUNITY_ENABLED` (on in every build profile), including Find a Coach. My Juniors stays for a parent while the flag is off. Clubhouse and the Points Table stay with the Club tab | Under-18s still see the locked screen on both. The app has no session hosting |
| Wellness | Readiness check-in and trend, match-day checklists and routine, mental-skills guides, recovery log, consented coach averages, support page | Warm-Up with guided breathing circle, Mind Nets, match-day checklists, My Routine, Talk to Someone, plus now **Readiness check-in with a four-week trend, Recovery Log and Sharing** (saved to your account) | The app's My Routine is the pre-ball routine and stays on the phone; the website's routine is the match-day checklist. The coach's team-averages page is website only. The website has no animated breathing circle |
| Academy | Catalogue, lessons marked on the server, progress, practice plan, track and graduate certificates, badges, daily games | Lesson player, practice plan, daily games, and now **certificates** for each finished track and for graduating | Coach-authored courses are not built anywhere |

## API routes added for the app

`/api/wellness/readiness`, `/api/wellness/recovery`, `/api/wellness/share`, `/api/academy/certificate/[track]`. Each acts only as the signed-in person (taken from the token, never from the request).

## Scores

New sources (migration `20261122000007_pillar_scores_rules.sql`): `community_post`, `community_session`,
`wellness_readiness`. They are paid only for successful, live actions and once per reference. The app's
own lesson and daily-check-in earning is unchanged.

## Building and submitting

See `expo/RELEASE.md`. The only Expo flag switched on in `eas.json` is `EXPO_PUBLIC_COMMUNITY_ENABLED`, in all three build profiles (owner approved, RC1, subject to safeguarding verification); every other flag stays off. No build is run by this repository change.

## Community since build 11 (website and app)

| Feature | Website | App |
|---|---|---|
| Partnerships: My Partnerships and Find a Partner (looking for, role, standard, availability, distance, Open to a new club) | Yes | Yes |
| Club Pages (clubs near you, Follow) | Yes, its own page | Yes, with a Follow button |
| Find a Coach | Yes, coaches in Partnerships | Yes, its own screen, same search |
| My Juniors | Yes, for a parent | Yes, for a parent |
| Parent approvals | Yes | Yes |
| Player Card (one profile with the Cricket CV) and Career Innings (add, change and remove seasons; clubs played for) | Yes | Yes |
| Applause (one per post, in-app notice) | Yes | Yes |
| Open to a new club badge | Yes | Yes |
| Notifications and push | Yes (list) | Yes (list; push to a signed-in phone) |
| Short for Saturday | Read, reply, post, close | Read and reply only |
| Messages (inside a Partnership) | Yes | Yes |
| Adult-to-junior contact, parent first (own flag) | Yes | No |
| Held private messages in the staff queue | Yes | n/a (staff use the website) |

## Notification taps (RC1)

Tapping a push opens `/community/notifications` when the payload carries one of the known id keys, the person is signed in, Community is on and the account is not locked. The payload never chooses a destination. Logic: `expo/lib/notificationRoute.ts`; wiring: `expo/hooks/usePushNotifications.ts`. Not yet run on a device.
