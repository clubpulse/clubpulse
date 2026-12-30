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

## Database checks (Tue 29 December 2026, owner-authorised signed-in Supabase dashboard session, project shiftup-platform, SELECT only)
Method: SQL editor, catalogue and aggregate queries only (migration names, column defaults, row counts, row-security flags, function execute grants). No customer rows, balances per person or secrets were retrieved. Nothing was applied or changed. The dashboard auto-created an empty "Untitled query" snippet in the owner's private SQL snippets; delete it if unwanted.

| Check | Result |
|---|---|
| Applied migrations | 150; latest version 20261227120628 (`20261227000005_awin_live_offers`) |
| Release candidate migrations not yet in production (by name) | exactly three: `20261229000001_scores_standard_rate_100`, `20261229000002_scores_pack_price_500`, `20261229000003_charity_fee_offset_default_100`. Name comparison only, not a content comparison |
| Current Scores conversion | NOT yet 100 per £1. `process_scores_payment` still contains the 500 rate; `scores_cashout_requests` does not exist |
| Charity and fee-offset rate columns | `charity_settings.scores_per_pound` and `club_fee_settings.scores_per_pound` both default to 500 |
| Existing charity / fee-offset overrides | none: both tables have zero rows. Migration 3 changes column defaults only |
| Queued cash-outs | 0 clubs with `pending_cashout` > 0 (sum 0). Nothing to revalue or decide before the window; re-run immediately before cutover |
| Scores packs | 5 active, all multiples of 500 (the set migration 2 reprices). Current prices were not read |
| Execute grants | `process_scores_payment` and `request_scores_cashout`: no execute for anon or authenticated |
| Row security | enabled on consent_records (2 policies), child_profiles (2), parent_child_links (2), safeguarding_alerts (0 policies, so client roles have no access), scores_payments (2), merchant_wallets (1), scores_packs (1), wellness_readiness (1), net_lab_balls (4) |
| `net_lab_balls.ball_pace` | column absent, as expected (PR #386 is deferred) |
| Schema fidelity vs release candidate | the three pending migrations apply on a local PostgreSQL on top of the verified baseline (19 harness tests). Not tested against a copy of the production schema |

Not checked: payment configuration beyond `SQUARE_ENVIRONMENT=production`, the content of every grant on every table, storage policies.

## Native Community discrepancy (investigated, nothing changed)
- Approved native configuration: `expo/eas.json` sets `EXPO_PUBLIC_COMMUNITY_ENABLED` to "true" in the development, preview and production profiles (commit `c3c5f2a2`, 17 December), asserted by tests.
- Reported "production native setting": the Vercel project variable `EXPO_PUBLIC_COMMUNITY_ENABLED` = false (production, plain).
- Finding: `EXPO_PUBLIC_*` values are inlined into the native binary at EAS build time. No non-test web code reads this variable, so the Vercel entry does not affect the native app or the website. The website is controlled by `COMMUNITY_ENABLED` (true in production). The two are not in conflict; the Vercel entry is stale or misleading and can be removed by the owner later.
- What is NOT known: which value the currently published native build contains. That depends on the build's profile and cannot be read from here.
- Owner verification: in `expo/`, run `npx expo config --type public` with the production profile environment, or open the EAS build page for the published build and read its environment; then on the installed build confirm an adult account sees the Community tab and an under-18 account sees the locked 18+ screen.

## Owner-run procedure for the encrypted flags (values cannot be read from here)
Vercel dashboard > project clubpulse > Settings > Environment Variables > Production. Reveal and record for each: UNDER_18_LOCK_ENABLED, LAUNCH_SCORES_ENABLED, COACH_CHAT_ENABLED, WARMUP_REWARDS_ENABLED, NETLAB_GVHMR_ENABLED (expected not true), and confirm NETLAB_GVHMR_USER_IDS is empty or intentional (do not paste ids anywhere). Compare with `FEATURE_FLAG_REGISTER.md`. Do not edit any value.
