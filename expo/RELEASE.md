# Build 13: launch parity with the website

This is the Expo side of the December 2026 launch restructure. **This pull request does not run an EAS build, an OTA update or a store submit, and it applies no database migration.** Nothing here is shipped until Ishwar says so.

Version stays **1.0.0**. `app.json` says build 13 (`ios.buildNumber`, `android.versionCode`), but with `appVersionSource: remote` and `autoIncrement` in `eas.json` the number EAS uses comes from its own counter, which is already past 13. The number in the file is only a label; check the number EAS reports when a build starts.

## What the app shows

- **Five tabs:** Home, Analysis, Academy, Wellness, Community. No Club, Fixtures or Profile tab. Community is hidden for under-18s (the pages and API refuse them as well). The Club tab appears only if `EXPO_PUBLIC_CLUB_TAB_ENABLED` is exactly `true` (it is not set).
- **Home is three things:** a greeting with the role name (Player, Coach, Parent or Club Admin) plus the Scores chip and Profile button; that role's four cards; Today's Steps. Nothing else.
- **Four cards per role,** from `GET /api/home/cards` (the same text and empty states as the website):
  - Player: Next step, My score this week, Latest fix, Daily check-in
  - Coach: Next session, Clips waiting for review, Wellness alerts, Student messages
  - Parent: My children, Child's week, Alerts, Report a concern
  - Club Admin: Club progress, Players needing attention, Pending invites and consents, Safeguarding queue
- **If the server cannot send the cards** (for example the app talks to a site that does not have the route yet, as with a preview build pointing at the live site before this is merged), Home builds the four cards on the phone from the same wording with nothing to show yet. No error box. **Merge and deploy this PR before the cards show real data.**
- **Several roles:** a person who holds more than one role chooses which to view under **Profile > View as**. Home and every tab then show only that role's content. The role chips are no longer on Home.
- **Tabs at launch:** a hero, up to four main cards and one "Take Guard" card. No Extras, no Run Chase banner, no club, fixture or points-table wording.
  - Analysis: Player sees My Progress, Coaches (find and book a coach), Twelfth Man, then Action Replay. Coach sees Form Guide instead of My Progress.
  - Academy: Match Play (Umpire's Call, Season Manager and the other games sit inside it) and Net Plan, then the Coaching Manual. Net Plan is in Academy only.
  - Wellness: Watch the Ball, Still Head, Between the Ears, Talk to Someone, then Mind Nets. Thought for the Day stays. Readiness is reached from the Player's Daily check-in card.
  - Community: until the Community opens in the app, a friendly "Community opens soon" card (and My Juniors and Add a Junior for a Parent only). My profile is reached from the Profile button on Home. Clubhouse and the Points Table are hidden with the Club tab.
- **Parked behind flags** (code kept, all default off): `EXPO_PUBLIC_HOME_EXTRAS_ENABLED` (streak and shield, Bonus Points menu, Scorebook list, Rewards, upsell), `EXPO_PUBLIC_TAB_EXTRAS_ENABLED` (every Extras tile and the Community "Next in" line), `EXPO_PUBLIC_RUN_CHASE_ENABLED` (the Run Chase banner), plus `EXPO_PUBLIC_FIXTURES_ENABLED`, `EXPO_PUBLIC_PAID_SCRATCH_CARDS_ENABLED`, `EXPO_PUBLIC_VOLUNTEERS_ENABLED`.
- **Locked screen:** shown only when the server says the account is locked (`GET /api/account/lock`). Sign out and Profile stay reachable.
- **Launch Scores:** "My score this week" comes from the server's card. The app never awards launch Scores.

## Server flags (all default off, set in Vercel, not in the app)

| Flag | What it does when `true` |
| --- | --- |
| `UNDER_18_LOCK_ENABLED` | Under-18s without a consenting parent are locked: the locked screen, and the API refuses them |
| `LAUNCH_SCORES_ENABLED` | The launch Scores rules and the weekly figure on "My score this week" |
| `COMMUNITY_ENABLED` | The Community (unchanged; see `COMMUNITY.md`) |

The app has no `EXPO_PUBLIC_` copy of the lock or launch Scores flags and must not get one. With the lock flag off the locked screen never appears. `supabase/migrations/20261202000001_launch_scores_rules.sql` is **not applied by this PR**.

## Before any build

1. Ishwar approves a preview build. After he says yes: `cd expo; npx eas-cli build --profile preview --platform all`.
2. Use demo accounts only. No real juniors, no real member data.
3. Do not add a secret to `eas.json`. `EXPO_PUBLIC_TURNSTILE_SITE_KEY` is the public site key only; never put `TURNSTILE_SECRET_KEY` or a service-role key in the app.
4. Never run a production build or `eas submit` from a pull request.

## Checks for a later preview build (demo accounts)

- Tab bar is exactly Home, Analysis, Academy, Wellness, Community; an under-18 has no Community tab.
- Each role's Home shows the four cards with the titles above, the role name at the top with no club name, and nothing below Today's Steps.
- Each tab: no Extras, no Run Chase banner, no club, fixture or points-table wording. A Player never sees My Juniors, Add a Junior or Form Guide.
- Talk to Someone (Wellness) and Report a concern (Parent card) are still reachable.
- Tapping a card opens its screen (Wellness, Analysis, practice plan, Rewards, Profile, the web page or the club screens).
- With `UNDER_18_LOCK_ENABLED` off, no locked screen. With it on (preview server only), an under-18 with no parent sees the locked screen; Sign out and Profile work.

## Captcha (Turnstile)

Supabase Auth captcha applies to the whole project, including this app. Sign-in, sign-up and password reset show a Turnstile check and send `captchaToken` when `EXPO_PUBLIC_TURNSTILE_SITE_KEY` is set at build time. Leave captcha protection **off** in the Supabase dashboard until a store build with that variable is the one people use.

## App Store notes

- Community is off in this build. Before a build that turns it on, update the App Privacy answers and the age rating, and add the moderation contact.
- Wellness screens save a readiness score, a recovery log and a sharing choice to the person's account (linked to the user, not used for tracking). General wellbeing information, not medical advice.
- Review notes: a demo account is in `scripts/seed-demo-club.ts` (demo project only).
