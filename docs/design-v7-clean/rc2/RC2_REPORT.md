# RC2 report (combined branch `design/shiftup-v7-clean`)

Commits: RC2-E `dd724259`; RC2-C `f34d3a4b`, `f8d9bd22`; RC2-A `efae55e0`; RC2-B `e84307d9`. Preview-only branch `preview/shiftup-v7-fixtures` (`07149e4d`) adds one gate file for the fixture routes and is never merged.

## Regression on `f8d9bd22` (local)
Web tsc, native tsc, ESLint, emoji lint (2,102 files), stack lint (2,334 files): clean. Full Jest: 266 suites passed, 2 skipped; 2,946 tests passed, 2 skipped, no failures. `next build --webpack` exit 0 with dummy environment values and mocked fonts (not a Vercel production-equivalent build); zero source maps. Homepage: the six `src/components/v6` files differ only in string literals (text-only diff check: 45 tokens, 0 flagged); the pixel and motion comparison was not completed because the RC2-C stream was stopped, so that remains unverified.

## Classification
Implemented and verified locally (mocks and scratch Postgres only): pack price 5 GBP per 500 Scores server-side with webhook amount checks; charity and fee-offset defaults 100 with no row changes; gift-card face-value checks on all paths; support page and locked-account signposting; general warm-up for eligible juniors with consent; adult-only server enforcement; charity admin role checks; AI companion and homepage factual copy.
Implemented but unverified: everything above in an authenticated session, on devices, in Firefox or WebKit, or with a screen reader; migrations on a production-equivalent schema.
Requires owner action: queued cash-out review; charity and fee-offset row review; licence and consent inputs for Phase 10D; GVHMR disabling steps (document only); media provenance declaration; safeguarding-lead sign-off; native verification on the iMac; non-production authenticated matrix.
Release blockers: migration cut-over and queued cash-outs; native and authenticated verification; production flag state (GVHMR); safeguarding sign-off; pack Scores pool has no spending path (keep `CLUB_SELF_CHECKOUT` off).
Deferred: admin-action role checks for Fee Offset, Raffle, Sponsor, Community Pot and Scratch Cards; per-player gift-card limit; native Childline list unification beyond the wording fix.

## Recommendations (no new functionality introduced)
1. Retain flat 1p per Score with no volume discounts. A discount deeper than the 20% cash-out margin would only matter if pack Scores could ever be cashed out, which is a separate decision.
2. Club Scores pool: the pack credit writes `clubs.scores_pool_balance` and nothing spends it. Keep `CLUB_SELF_CHECKOUT` off until an allocation path is specified and approved.
3. Preserve historical balances and queued cash-outs: no revaluation; review each queued request individually (bounds 0.0016 to 0.008 GBP per Score).
4. Preserve existing club charity and fee-offset rows; review rows at 500 per club with the reconciliation list before any change.
5. Retain gift-card tiers (0, 5 and 12 per cent subsidy); provider cost is not in the repository.
6. Cut-over: apply the three migrations first, then deploy code, with purchases and cash-outs paused for the window; see `commercial/FINANCIAL_CUTOVER_AND_RECOVERY_PLAN.md`.

Detail: `commercial/`, `safeguarding/`, `production/GVHMR_PRODUCTION_DISABLING_INSTRUCTIONS.md`, `MEDIA_PROVENANCE_REGISTER.md`, `PHASE_10D_STATUS.md`, `OWNER_DECISION_REGISTER.md`.
