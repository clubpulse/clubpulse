# Production read-only verification (Tue 29 December 2026)

Method: Vercel project environment listing for `clubpulse` (read only). No value was written. Encrypted values were requested decrypted and the API returned ciphertext, so they were NOT read. No secret was printed or stored.

## Confirmed
| Setting | Production | Note |
|---|---|---|
| COMMUNITY_ENABLED | true (plain) | Community is on |
| EXPO_PUBLIC_COMMUNITY_ENABLED | false (plain) | Native Community entry is off |
| SQUARE_ENVIRONMENT | production (plain) | Preview uses sandbox |
| COMMUNITY_JUNIORS_ENABLED, COMMUNITY_JUNIOR_DMS, COMMUNITY_CROSSBAND_ENABLED | not set | Code requires === 'true', so all OFF |
| NET_LAB_PACE_STORED | not set | OFF (and its column migration is not in this release) |
| NEXT_PUBLIC_FIXTURES_ENABLED, CLUB_DASHBOARD_ENABLED | not set | defaults apply |

## Present but value NOT readable (encrypted): owner to read in the Vercel dashboard
UNDER_18_LOCK_ENABLED (preview and production), COACH_CHAT_ENABLED, EXPO_PUBLIC_COACH_CHAT_ENABLED, LAUNCH_SCORES_ENABLED, WARMUP_REWARDS_ENABLED, NETLAB_GVHMR_ENABLED and NETLAB_GVHMR_USER_IDS (production). Owner to confirm NETLAB_GVHMR_ENABLED is not true unless intended.

## NOT done (no database access from here)
Production migration history, schema defaults, existing overrides, queued cash-out reconciliation and payment configuration need SQL against the production database. The workspace has no Supabase tool or credentials. Run `docs/release-v8-0/` MIGRATION_INVENTORY.md section queries read-only in the Supabase SQL editor, or authorise a browser-pane session for the owner-signed-in dashboard.
