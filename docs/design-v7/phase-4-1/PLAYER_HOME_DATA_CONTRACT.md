# Player Home data contract (Phase 4.1)

Pure rules: `src/lib/home/player-home.ts`. Loaders: `src/lib/home/player-home.server.ts`. All loaders scope to the signed-in user id.

| Data | Source | State handling |
|---|---|---|
| Analyses | `analysis_results` (user_id, exact count + latest 30, includes `session_id`; falls back without it on older databases) | `Loaded<{total,rows}>`: ok / empty / error. Error is never shown as 0 |
| Nets this week | existing `netsSessionsThisWeek` (`lib/home/nets.ts`) | unchanged |
| Scores this week | `scores_ledger`, sum of positive amounts, 7 days | error shows "Unavailable" |
| Bookings | `coaching_bookings` pending/confirmed with listing title | error gives the Schedule error state |
| Fixtures | existing fixtures query | listed only if `!isParked('/availability')` |
| Coach AI entitlement | `getPaidAccess(userId, email)` (same check the API makes) | if unreadable, row stays open and the route decides |
| Wellness | `!audience.junior && !isParked('/wellness')` | presentation only, not access control |

Result routing: `analysisHref(row)`. Correction to audit P4-03: single-result routes did exist.
