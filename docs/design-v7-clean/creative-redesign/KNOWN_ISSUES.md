# Known issues (creative redesign)

Issues found during the redesign work that sit outside its authorised scope. Recorded, not fixed.

## Signed-in app

1. Player Home, Today tab: the "LAST SESSION" label at the top of the one-fix card is clipped (the label sits half under the dark panel on desktop and on phone). Seen in the `player-home` and `player-today` fixtures at 1440 and 390 widths. Cause not investigated. The signed-in app is out of scope for the public redesign, so it is not fixed, and these two screens are not used in public captures. Progress and Schedule screens are used instead.

## Capture notes

2. The development server shows a Next.js "1 Issue" overlay badge in fixture screens. It is hidden in captures only. The issue itself was not investigated.

3. Coach roster, review queue, sessions and players progress fixtures fetch data client-side. Without a backend they render "Loading" or "could not load" states, so they are not captured. Coach Home is captured instead. A later pass with a stubbed data layer could add them.
4. Community feed, Academy lesson and Academy states fixtures contain placeholder wording ("Placeholder post for layout"). Captures are flagged `caution` in the manifest.

## Final media closure
5. RESOLVED: `src/__tests__/view-rls.postgres.test.ts` failed with "connection refused" because the sandbox PostgreSQL 16 cluster had stopped (stale pid file). Restarting the local cluster (`pg_ctlcluster 16 main start`) made it pass 2/2. The test and its SQL were not changed.
6. See `FINAL_MEDIA_CLOSURE.md` for the open photography requirements and the items not performed.
