# Production configuration report (read-only, 29 December 2026)

Method: the Vercel project `clubpulse` environment-variable listing was read through the connected Vercel tool. Only key names, targets, variable types and the values of non-secret plain configuration flags were examined. No secret was decrypted or recorded. Anything stored as encrypted or sensitive is **Unverified**. Supabase (migration state), the live deployment build log and the live site were not accessed. Repository defaults were not used to infer production values.

| Item | Finding | Status |
| --- | --- | --- |
| `NETLAB_GVHMR_ENABLED` | Present for production, stored encrypted; value not readable | **Unverified** (cannot confirm it is off) |
| `NETLAB_GVHMR_USER_IDS` | Present for production, non-empty, encrypted; contents not read | **Unverified**; a non-empty allow-list exists, owner to confirm intent |
| `NETLAB_GVHMR_DIR` | Not present in the Vercel environment | Absent (the wrapper has no directory configured on Vercel) |
| `COMMUNITY_ENABLED` (web) | Plain, production and preview: `true` | Verified as listed |
| `EXPO_PUBLIC_COMMUNITY_ENABLED` | Production plain value `false` in Vercel; the native build reads `eas.json`, not Vercel, where it is `true` | Discrepancy to document; Vercel value does not drive the native app |
| `UNDER_18_LOCK_ENABLED`, `COACH_CHAT_ENABLED`, `LAUNCH_SCORES_ENABLED`, `WARMUP_REWARDS_ENABLED`, `NEXT_PUBLIC_PLAYER_CHECKOUT` | Present, encrypted | **Unverified** values |
| Payments | Both Stripe keys (sensitive) and Square configuration (plain plan ids, sensitive token and webhook key) are present for production | Both providers configured; which is used per flow needs code confirmation (see commercial report) |
| Scores migration state | Not accessible | **Unverified** |
| Production build | Not accessible (no deployment log read) | **Unverified**; local build results are in `PRODUCTION_BUILD_RESULTS.md` |
| Font delivery | `next/font` self-hosts fonts in a local build | Verified locally only |
| Dev-preview exclusion | Verified in a throwaway patched build in Phase 11; RC1-A repeats it on the release candidate build | See `PRODUCTION_BUILD_RESULTS.md` |

Nothing was changed. The production GVHMR wrapper remains inactive in the repository.
