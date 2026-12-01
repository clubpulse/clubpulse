# Club dashboard (behind a flag, example data only)

`/club/dashboard` shows one of four role views for a club. It is **off** unless `CLUB_DASHBOARD_ENABLED` is exactly `true`; with it off the page returns 404 and nothing else changes. Every view carries an **Example data** badge: all names and numbers come from `src/lib/club-dashboard/fixtures.ts` ("Player A", "Coach A", "Example Cricket Club"). No production table is read.

## Turn it on in a preview

In Vercel, set `CLUB_DASHBOARD_ENABLED=true` for the **Preview** environment only and redeploy. Leave it unset in Production. In a preview or local build a role switcher appears and any signed-in person can open any view. In production, with the flag on, a person gets only the views their club role allows (club admin gets Admin, club coach gets Age-group coach). Head coach and Welfare officer have no stored role yet, so they open in previews only.

## The four views

| View | Sees | Never sees |
|---|---|---|
| Head coach | 8-week pillar trends (0 to 100), age groups improving or stalling (U11 to U17), coach activity | any individual player, welfare or consent data |
| Age-group coach | own squad only: scores with High/Medium/Low confidence, who to work with, drills set against done, workload, availability | other squads, welfare or consent detail, club accounts |
| Admin / chair | active users, usage, plan and billing, membership counts | any player row or name, technique or welfare data |
| Welfare officer | wellness and injury flags, consent and age-verification progress, junior filming consent, alert log | scores, drills, technique or any performance data |

Low confidence means no score and no work-on flag. Community is shown as off ("off until moderation exists") and has no feed or chat.

## How access is enforced

`src/lib/club-dashboard/loaders.ts` has one loader per role. Each builds its view field by field, so a field a role may not see is never copied in. Before a view leaves, `guard.ts` walks it and throws on any forbidden key (or, for Admin and Head coach, any player label). The page calls only `loadClubDashboard(role)` on the server, and the components only receive its result. Hiding something in the UI is never the control.

## Migration

`supabase/drafts/club_dashboard.sql` is a **draft and is not applied to any database**. It is kept out of `supabase/migrations` so `supabase db push` does not apply it (version `20261130000002` is `rls_hardening.sql` only). It adds the role table and the per-role tables with row-level security (each role reads only its own tables; the age-group coach only their own squad's rows; no `anon` access; writes by the service role). The app does not use these tables yet.

## Not done yet

- Real data loaders to replace the fixtures, with the migration reviewed and applied on purpose.
- A stored head coach and welfare officer role, and the age group for an age-group coach (it is fixed to U13 in the example).
- A menu link (the page is reachable only by its address while the flag is on).
- Small-number suppression on aggregate counts, before real data is used.
