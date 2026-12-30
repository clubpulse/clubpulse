-- ─────────────────────────────────────────────────────────────────────────────
-- RC2-A (OWNER REVIEW ONLY: prepared locally, NOT applied to any database).
--
-- Club-funded Scores packs: GBP 5 per 500 Scores (owner decision, RC2).
-- The application derives the charged price from scores_amount on the server
-- (src/lib/scores/pack-pricing.ts) and does not read this column when charging,
-- so the code is correct whether or not this migration has been applied. This
-- migration only brings the catalogue column into line so reports and any other
-- reader of scores_packs agree with what is charged.
--
-- It does NOT:
--   • change any pack quantity (scores_amount), name, description or sort order
--   • touch scores_pack_purchases (historical purchases keep the price paid)
--   • touch clubs.scores_pool_balance, or any wallet, ledger or cash-out row
--   • touch any live Stripe product or price (checkout uses inline price_data)
-- Only active packs whose scores_amount is a whole multiple of 500 are repriced.
-- Rollback: docs/design-v7-clean/rc2/commercial/ROLLBACK_scores_pack_price_500.sql
-- ─────────────────────────────────────────────────────────────────────────────

UPDATE public.scores_packs
SET price_pence = (scores_amount / 500) * 500
WHERE is_active = TRUE
  AND scores_amount > 0
  AND scores_amount % 500 = 0
  AND price_pence <> (scores_amount / 500) * 500;

COMMENT ON TABLE public.scores_packs IS
  'Catalogue of Scores packs clubs can buy. GBP 5 per 500 Scores (RC2). The charged price is derived on the server from
   scores_amount; price_pence is informational and kept in step with it.';
