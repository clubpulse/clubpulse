-- Under-18 accounts and Wellness / Coach AI: the data-layer boundary.
-- NOT applied by the app or by Claude. Review, then apply to PRODUCTION Supabase (nzdejcuvqpebmcqahups) by the owner.
-- Roll back with supabase/rollbacks/20261228000001_junior_feature_data_boundary.down.sql.
--
-- Why: the application refuses under-18 accounts on every Wellness and Coach AI page, route and action, but the table
-- policies were own-rows-only for every age. A junior holding a signed-in session could therefore call the database
-- API directly (anon key plus their own token) and read, write or change their own rows without using the app.
--
-- What: one RESTRICTIVE policy per table, ANDed with the existing own-rows policy. It lets a signed-in session touch
-- the table only when public.is_adult_for_features(auth.uid()) is true. Existing rows are NOT deleted or changed: a
-- junior's historical rows stay in place, hidden from that junior's own database session, and are still visible to
-- the service role (the app's admin client, safeguarding and administrative access) which bypasses row security.
-- Existing own-rows policies, consent tables, the lock and adult access are untouched.
--
-- The rule matches lib/safeguarding/adult-features.ts: date of birth known and 18 or over, and no active club
-- membership marked junior. An unknown date of birth is NOT enough: club_members.is_junior is NOT NULL DEFAULT FALSE,
-- so "false" cannot tell "marked adult" from "never marked", and is not evidence of age.

CREATE OR REPLACE FUNCTION public.is_adult_for_features(p_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT p.date_of_birth IS NOT NULL AND p.date_of_birth <= (CURRENT_DATE - INTERVAL '18 years')
       FROM public.profiles p WHERE p.id = p_user LIMIT 1),
    false)
  AND NOT EXISTS (
    SELECT 1 FROM public.club_members m
     WHERE m.user_id = p_user AND m.is_active IS NOT FALSE AND m.is_junior IS TRUE);
$$;
REVOKE ALL ON FUNCTION public.is_adult_for_features(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_adult_for_features(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'wellness_readiness', 'wellness_checklist_ticks', 'wellness_routines', 'wellness_recovery',
    'wellness_share_consent', 'wellbeing_checkins', 'ai_conversations'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ': adults only', t);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_adult_for_features(auth.uid())) WITH CHECK (public.is_adult_for_features(auth.uid()))',
        t || ': adults only', t);
    END IF;
  END LOOP;
END $$;
