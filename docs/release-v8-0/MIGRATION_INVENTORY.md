# Production migration inventory (RC vs main)

Migrations in the RC that are not on main: three, all dated 29 December 2026.
1. `20261229000001_scores_standard_rate_100.sql`: new append-only `scores_cashout_requests` table (service role only); replaces `process_scores_payment` so NEW payments use 100 Scores = £1. Does not rescale balances or touch historical rows or queued cash-outs.
2. `20261229000002_scores_pack_price_500.sql`: updates `price_pence` for ACTIVE packs whose size is a multiple of 500 (£5 per 500). Server derives the charged price regardless. Does not touch historical purchases.
3. `20261229000003_charity_fee_offset_default_100.sql`: changes column DEFAULTS only. Existing rows untouched.

Rollback scripts exist in `docs/design-v7-clean/rc2/commercial/` for 2 and 3 and the RC1 folder for 1.

Not verified: whether every earlier migration on main has been applied to production; whether the function replaced in 1 matches the current production definition (needs a read-only comparison against production by the owner or an authorised session); behaviour against a copy of production data. Real Postgres tests pass locally only if the regression result says so (see VERIFICATION_LOG.md).
