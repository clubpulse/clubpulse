# Community: turning it on, and turning it off again

The Community (Feed, Player Cards, Partnerships, Club Pages, Messages) is off by default. Nothing in it is live until
`COMMUNITY_ENABLED` is exactly `true` in the Vercel environment. Do not flip it from code or from a pull request.

## Before you turn it on

Preferably on a **preview or demo environment first**. If shiftup.club already has real under-18 members, do not
enable it there until every box below is ticked and a person who handles safeguarding at the club has agreed.

- [ ] All Community migrations are run in Supabase: `20261121000001_community.sql`, `20261122000002_community_follows.sql`, `20261122000003_community_moderation.sql`, `20261122000004_community_sessions.sql`
- [ ] `ANTHROPIC_API_KEY` is set. Without it the safety check **holds every post** (it fails closed), so nothing goes live.
- [ ] At least one SHIFTUP staff account has `profiles.role = 'admin'` and can open `/admin/community/reports`
- [ ] Someone has agreed to look at that inbox daily (held posts wait there until a person decides)
- [ ] `COMMUNITY_ENABLED` is set to `true` (no quotes, no spaces). `EXPO_PUBLIC_COMMUNITY_ENABLED` is a separate flag for the phone app and needs a new app build; leave it off for now.

## Smoke test (use fictional accounts, one adult and one junior in different clubs)

1. Adult posts "Great net session tonight" at `/community/feed`. Expected: appears (or "only you can see this" if the AI is slow).
2. Adult posts a phone number or "message me on WhatsApp". Expected: refused with a reason, not stored.
3. A post that was held does **not** show for the other account, and shows in `/admin/community/reports` as Held.
4. Staff clicks Allow. Expected: it now shows for the other account.
5. Other account reports a post. Expected: it shows as Reported; Remove takes it off the feed.
6. Adult tries to open the junior's profile URL directly (no shared club, not staff, not parent). Expected: "Profile not found".
7. Adult tries to follow the junior. Expected: refused.
8. Junior and adult cannot message each other unless the existing rules allow it (see `rules.ts`, `mayMessage`).
9. Block a person. Expected: their posts vanish from your feed and they cannot message you.
10. Adult sets up nets at `/community/near`. A junior account must not see it. A coach sets up a junior session; an adult outside that club must not see it, and a junior at another club cannot join it. A place like "my house" is refused.
11. Linked parent opens `/parent/community`. Expected: sees the child's Player Card, posts, Partnerships and follows, but no private messages.

If any step fails, stop and switch it off.

## Rollback

1. In Vercel, set `COMMUNITY_ENABLED` to `false` (or delete it) and redeploy. Every Community page shows "not open yet" and every Community API and action refuses.
2. Content is not deleted. Turning it back on restores it.
3. If something harmful was posted, open `/admin/community/reports` first and Remove it, then switch off. Decisions are logged in `community_moderation_events`.

## Known limits

- The phone app has its own flag and is not covered by this checklist.
- Date of birth is collected at sign-up (and asked for once from existing accounts). Under 18 by date of birth, or marked junior by a club admin, makes someone a junior. The date is declared by the person, not proven, so a false date cannot be ruled out; a club admin's junior mark always wins over a date that says 18 or over.
- The Community is closed to anyone with no date of birth, and to any junior with no verified parent linked to their account (shown as "pending"). They see nobody and nobody sees them. The services refuse them as well as the screens (`src/lib/community/age.ts`, `getViewer`, `people`).
- A club admin links a child record to the junior's own account in Safeguarding → Registered children → Community account, and a parent verifies the link.
- Feed and Net Challenges stay in the menu while the network is closed. They open a coming-soon page and do not load posts or scores. The other network links appear only when this flag is on.

## Junior-to-junior connections
Two juniors connect only after a verified parent of each child has approved. Both children say yes first; the connection then waits (`awaiting_parents`) and every verified parent of both children is asked in Parent Community ("Waiting for your yes"). It opens when each child has at least one approving parent; any parent declining closes it. Nothing can be sent between the two until it opens. A junior with no verified parent is shut out of the Community entirely (see the age gate above), so there is no "no parent" case to connect through. Each step is logged in `community_connection_events` (`sent_to_parents`, `parent_approved`, `parent_declined`, `accepted`). This replaces the briefer rule of notifying parents after the connection, and the earlier one that needed both parents verified before either child could say yes.

## When the AI safety check is unavailable
Posts, comments and messages are held for staff. Nets/pick-up sessions and Short for Saturday games are now held the same way: saved with status `held`, hidden from everyone but staff, and shown in `/admin/community/reports` (Allow releases them, Remove takes them down). A plain rule refusal, such as a phone number or a private address, is still refused and not stored.

## Adult-to-junior contact (parent first)

Off by default and separate from `COMMUNITY_ENABLED`. It needs `COMMUNITY_CROSSBAND_ENABLED` to be exactly `true` as well, and migration `20261122000009`. Leave it off until the club's safeguarding lead has agreed it.

- Only a coach or club admin of a club the young person belongs to can ask, and only with a current enhanced DBS check recorded at that club (Admin → Safeguarding → DBS, status valid, not expired).
- The request goes to the young person's club-verified parent first. The young person is asked only after a parent approves.
- An approved contact is the only way an adult and someone under 18 can message. The parent can read the conversation (read only, each visit is logged) and end it at any time. If the adult's DBS lapses, the thread stops working.
- A parent's "no" blocks the same adult from asking again for 90 days. An adult can have at most 5 requests waiting on a parent.
- Every step is recorded in `community_guardian_events`.
- To switch it off: remove the variable and redeploy. Existing contacts stop working at once.

## Safeguarding controls
- **Private messages are off for under-18s.** Nothing private is read or sent to or from a junior, whatever the connection or parent-approved contact says, until `COMMUNITY_JUNIOR_DMS=true` is set. Do not set it until messages are checked as they are sent and the safeguarding lead agrees. This is a new variable; it is unset by default, so nothing needs changing for it to stay off.
- **Linking a child to an account needs a current enhanced DBS check.** Only a club admin with a valid, unexpired enhanced check recorded at that club (`dbs_checks`) can link a child record to an account, because linking is what makes an account a junior. Any club admin can unlink, which only makes things safer. Named safeguarding training as an alternative to a DBS check is not built.
- **Verifying a parent also needs a current enhanced DBS check.** Verifying a parent link (web route `PATCH /api/club/children`, and the mobile approval queue) makes that person a verified parent who can approve a child's connections, so the same DBS rule applies (`hasCurrentDbsAt`).
- **Safeguarding tables are written by the server only** (migration `20261122000020`). `parent_child_links`, `child_profiles`, `consent_records` and `dbs_checks` allow signed-in users to read their own rows but not to write through the public API; before this, a signed-in user could add a verified link to any child, read and edit that child's record, record consent for any child, or (as a club admin) add their own "valid" DBS check. DBS checks are recorded by SHIFTUP with the service role or SQL editor. Anything that must write these tables has to do it server-side with the service role.
- **Date of birth is still declared, not proven.** A junior who enters an adult date of birth is treated as an adult. Closing that needs a date of birth a club admin has confirmed against club records; it is not built.
- **Report a concern** is on every post, comment, profile and private message, with a "call 999 if a child is in immediate danger" prompt, and a note at the foot of every Community page. Reports land in the review queue at `/admin/community/reports`. Sessions (nets and pick-up) and Short for Saturday games can be reported too, as themselves and not as their host's profile (migration `20261122000021`); staff can Remove or mark them handled from the same queue.
- **A junior session names a responsible adult.** The host names an adult member of the club who holds a current enhanced DBS check recorded at that club (`dbs_checks`: valid, enhanced, not expired). The server checks this when the session is created and again whenever it is shown or joined, so a lapsed check takes the session out of sight. The card shows the adult's name and that they hold a current enhanced check, never certificate details (`responsible_adult_id`, migration `20261122000022`). Junior sessions created before this have no named adult and stop showing until recreated with one. Adult sessions are unchanged.
- **A parent must be an adult.** Registering a child (web or app) and verifying a parent both need the parent's account to have a real date of birth showing 18 or over, and not be marked a junior by the club on every membership. No date of birth is a refusal. This is declared age: it stops a junior or an account with no date of birth being a parent, not someone who lies about their age. Parent oversight, and acting for a child, also need the link to be verified by a club.
- **Posts, comments and messages record when their text was last edited** (`updated_at`, set by a trigger only when `body` changes, migration `20261122000023`). Nothing in the app edits them today; this is for scans that look for edited content.
- **A named safeguarding lead owns the review queue.** The software cannot hold that role. Until one is appointed it is the founder. Suggested: urgent items within an hour, everything else within 24 hours; club concerns to the club welfare officer then the ECB safeguarding team; concerns about an adult who works with children to the LADO; a child in immediate danger to the police; sexual images of children to the Internet Watch Foundation; grooming to CEOP.

## Safeguarding alerts

When a report is filed or the safety check holds a post, comment, message, session or game, the active safeguarding **lead** and **deputy** are emailed straight away (and sent an Expo push if their account has a token). The message gives the item type, whether it involves a junior, the reason and a link to `/admin/community/reports`. It never contains the reported content, and for a junior item it leaves out what the reporter wrote.

- Tables (service role only, no client policies): `safeguarding_contacts`, `safeguarding_alerts`, `safeguarding_alert_deliveries` (migration 025). One event is one alert; each recipient gets one email and, if they have a token, one push. Every delivery has `status`, `attempts` and `sent_at`.
- Failures are retried after 1, 2, 4, 8 then 15 minutes, up to 10 attempts. Retries run when any alert is raised, when the moderation queue is opened, and from `GET /api/cron/safeguarding-alerts` with `Authorization: Bearer $CRON_SECRET`. **Something must call that URL every minute** (Vercel cron on a plan that allows it, or any pinger) for retries to happen with nobody in the queue. Nothing is scheduled by this change.
- The queue shows a red banner when no contact is configured and an amber one when deliveries have failed.
- Set the contacts once, in the SQL editor (email is required for email, `user_id` for push):

```sql
INSERT INTO public.safeguarding_contacts (role, name, email, user_id)
VALUES ('lead', 'Ishwar Suresh', 'LEAD_EMAIL', NULL);   -- then the deputy: role 'deputy'
```

## Under-18s switch (`COMMUNITY_JUNIORS_ENABLED`)

Under-18s can use the Community only while `COMMUNITY_JUNIORS_ENABLED` is exactly `true`. Unset, empty, `TRUE`, `1`, `yes`, `true ` and everything else mean off. **It is off by default, so juniors are shut out until it is set.** Turn it on only with the safeguarding lead's written sign-off. Adults are never affected.

While it is off, enforced in the service layer (so every API route, server action and the mobile app are covered):
- A junior (club-marked or under 18 by date of birth) is shut out like an account with no date of birth: every action returns "The Community is not open to under-18s yet." and they see no clubs.
- Nobody else sees them or their words (Feed, comments, Find a Partner, Player Cards, Partnerships).
- Junior sessions are hidden from everyone, and cannot be created or joined.
- Junior matching and connecting are closed; parent approval of junior connections, adult-to-junior contact (`COMMUNITY_CROSSBAND_ENABLED`) and junior messaging (`COMMUNITY_JUNIOR_DMS`) are closed even if their own flags are `true`. Turning the switch on does not turn those on; each still needs its own flag.
- Reporting, blocking and parents' oversight still work.

## Club-confirmed date of birth (`DOB_CONFIRMATION_REQUIRED`)

A date of birth is typed in by the family. A club admin can confirm a junior member's date after checking it against what the club holds (Safeguarding page, "Confirm dates of birth"). The confirmation is `profiles.dob_confirmed_by` and `dob_confirmed_at` (migration 026).

- Only the server action `confirmDobAction` writes it, and only for a junior who is an active member of a club where the caller is an active club admin, for the exact date the admin was shown, and never for their own. Migration 026 also stops anon and signed-in database roles from setting, changing or clearing it directly. Changing the date of birth clears the confirmation.
- With `DOB_CONFIRMATION_REQUIRED` exactly `true`, a junior (club-marked or under 18 by date) also needs a confirmed date before any junior feature opens; adults are not affected. Off by default. **Apply migration 026 before turning it on**: only then does the app read the two columns.
- "Confirmed" means a club admin checked it, not that SHIFTUP has seen a document.

## Names (first version of the network)

The Community reads like a simple professional network with cricket wording. The names are the same on the website and in the app. Rules did not change; only names, and where things sit.

| Name | What it is | Was |
|---|---|---|
| Player Card | One profile: headline, about, role and style, standard, availability, Open to a new club, Career Innings. One set of words for the Community and the Cricket CV | Community profile, Scorecard, and the separate Cricket CV words |
| Career Innings | Section on the Player Card: clubs played for and season stats from the Cricket CV | New |
| Partnerships | One tab, two views: **My Partnerships** (accepted, mutual) and **Find a Partner** (the people search, with filters) | Connections, My Squad, Find a Teammate |
| Feed | Text posts, with the same scope filters | Feed |
| Applause | One per person per post; the author gets an in-app notice once | Like |
| Messages | Adult to adult, only inside a Partnership. Rules unchanged | Mid-Pitch Chat |
| Club Pages | Club profile and Follow, on the website (`/community/clubs`) and in the app | Club profile |
| Find a Coach | Coaches near you, on the website and in the app. Same people search, already set to coaches. Adults only | A filtered Find a Partner |
| My Juniors | A parent's children, consents and safeguarding, on the website (`/parent/juniors`) and in the app. Live even while the network is closed | Safeguarding list |
| Parent approvals | Yes or no to a child's new connection. Website: `/parent/community`. App: Approvals | Parent Community |
| Open to a new club | A badge on the Player Card and the "Club" filter in Find a Partner | Open to hearing from other clubs |

Old addresses keep working: `/community/connections` and `/community/match` redirect to `/community/partnerships`, and `/api/community/connections` is unchanged. `/api/community/profile` now returns and saves the whole Player Card, and a client that sends only the old fields keeps the cricket fields it already had.

### One profile, and what is checked

- The Player Card is saved by `savePlayerCard` (`src/lib/community/player-card.ts`). Headline, about, clubs played for and the club names in Career Innings go through the two-step check (`moderation.ts`) together; if it holds any of them, nothing is saved. The Cricket CV editor (`upsertCVProfile`, `addSeasonStats`) now uses the same check, so words that can be shared publicly are never unchecked, and copies headline, about, role, styles and clubs onto the card.
- Words already in a Cricket CV are not copied to anyone's card on their own (that would publish unchecked text). The owner's editor starts from them and they reach others only after the owner saves and the check passes.
- No existing data is moved or deleted. There is no backfill.

### Public Cricket CV links are for known adults only

A public CV link (`/cv/<slug>`) never shows a junior, and never shows someone whose age is not known. `getPublicCV` and `togglePublic` require an adult with a date of birth (`mayShareCvPublicly`: the same age rules as the rest of the Community), checked on every read, so someone who becomes a junior after sharing disappears at once. Migration `20261209000001_player_card.sql` adds a database trigger so `is_public` can never be set for anyone who is not a known adult (`is_known_adult`), whoever writes it, and switches off any CV that is public today for someone who is not a known adult. Two more triggers (on `profiles.date_of_birth` and on `club_members.is_junior`) switch a CV off in the same statement when its owner is marked a junior or their date of birth is removed or changed to under 18, so nobody has to wait for a page load or a save. Getting back to adult does not switch a CV on again; the person does that. **It is not applied.** Apply it to staging first, check a junior's old link and an adult's link, then production after a backup. Until it is applied the app-level check already hides these CVs, but a direct database read of a public row for someone who stops being an adult would still work. The public read policies are left as they were on purpose: a policy that calls `is_known_adult` would need EXECUTE for anon, and no migration may grant to anon.

Because of the unknown-age rule, an adult with no date of birth loses their public CV link until they add one. The Community needs a date of birth anyway.

### Applause notice needs the migration

The same migration adds `applause` to the notification kinds. Until it is applied the Applause itself works, the author's notice is simply not stored.

### Career Innings on the phone

The phone adds, changes and removes seasons on your own Player Card through `/api/community/seasons` (GET, POST with an optional `id`, DELETE). A season's club name and best bowling go through the same two-step check as the website; if either is held nothing is saved and the person is told why. Clubs played for is part of the Player Card save. Only your own seasons can be changed, and only while the Community is open to you.

### No direct client writes to the Cricket CV

`cricket_cv_profiles` and `cv_season_stats` used to let any signed-in user insert, update and delete their own rows through the database API, which skipped the two-step check and the adults-only rule. The same migration replaces those policies with owner SELECT only (public CVs keep their existing public read policy) and revokes INSERT, UPDATE, DELETE and TRUNCATE from anon and authenticated. Every write goes through the server with the service role: the website's Cricket CV page (`src/lib/actions/cricket-cv.ts`) and the phone's `/api/community/profile` and `/api/community/seasons`. Those names the fields they accept and take the owner from the session. The phone never wrote these tables directly. **Apply the migration to staging and save a CV, add and delete a season, and switch the link on as an adult before production**; until it is applied the old policies are still in force.

