-- Rolls back 20261216000003_netlab_profiles_grants.sql: back to the grants 20261215000005 left (update of batting_hand only).
-- The revoked DELETE and TRUNCATE were never granted by 20261215000004, so nothing is restored for them.
REVOKE UPDATE ON public.netlab_profiles FROM authenticated;
GRANT UPDATE (batting_hand) ON public.netlab_profiles TO authenticated;
