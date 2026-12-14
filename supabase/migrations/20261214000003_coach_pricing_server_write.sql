-- Coach prices are public to read and are written by the server, which checks the account is a
-- coach and that the price is at least £10. The previous policy let any signed-in user insert or
-- change a sheet whose coach_user_id was their own id.
--
-- Not applied by this change. Apply on staging first, after 20261213000001_v6_square_marketplace.sql.

DROP POLICY IF EXISTS coach_pricing_own_write ON public.coach_pricing_sheets;

REVOKE INSERT, UPDATE, DELETE ON public.coach_pricing_sheets FROM PUBLIC, anon, authenticated;
