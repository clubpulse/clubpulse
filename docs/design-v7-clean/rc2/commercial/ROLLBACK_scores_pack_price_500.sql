-- Review only. Not in the migrations directory so it can never run automatically.
-- Restores the previous catalogue price column (GBP 1.50 per 500 Scores) for the five seeded packs by scores_amount.
-- It does not and cannot undo any purchase made at the new price: scores_pack_purchases is never modified by either direction.
UPDATE public.scores_packs SET price_pence = (scores_amount / 500) * 150
WHERE is_active = TRUE AND scores_amount % 500 = 0 AND scores_amount IN (2500, 5000, 10000, 25000, 50000);
COMMENT ON TABLE public.scores_packs IS 'Catalogue of Scores packs clubs can buy. £1.50 per 500 Scores (face value £1). The 50% markup is ClubPulse revenue.';
