-- Security hardening, part B (RLS, grants, function search_path).
--
-- What this does (all idempotent, safe to run twice):
--   1. Pins search_path = public, pg_temp on our own functions that had none
--      (includes pitch_observation_limit and action_baseline_clip_limit).
--      Extension functions (pgcrypto) are not touched.
--   2. Server-only tables that have RLS on and no policy are DENY-ALL for the
--      browser roles. They are only read and written with the service-role key
--      (createAdminClient). We make that explicit: REVOKE ALL from anon and
--      authenticated, and record why in a table comment.
--   3. Two of those tables hold a user's own rows, so they also get an
--      owner-only SELECT policy: community_notifications and game_plays.
--   4. Removes EXECUTE from anon, authenticated and PUBLIC on
--      checkout_volunteer_shift and mark_volunteer_no_show. They are SECURITY
--      DEFINER, check nothing about the caller, and are only called with the
--      service-role key.
--   (The two owner views are left as they are; the 20261125 view migration documents why.)
--
-- Roll back:
--   ALTER FUNCTION <name>(<args>) RESET search_path;   -- per function in step 1
--   GRANT ALL ON <table> TO anon, authenticated;        -- per table in step 2
--   DROP POLICY community_notifications_owner_select ON community_notifications;
--   DROP POLICY game_plays_owner_select ON game_plays;
--   GRANT EXECUTE ON FUNCTION checkout_volunteer_shift(uuid, text), mark_volunteer_no_show(uuid) TO authenticated;
--   COMMENT ON TABLE <table> IS NULL;                  -- for the comments.
-- Apply to production only after a fresh backup, by a human.

-- 1. search_path ------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'action_baseline_clip_limit', 'pitch_observation_limit',
        'club_stripe_accounts_set_updated_at', 'club_subscriptions_set_updated_at',
        'merchant_wallets_set_updated_at', 'update_updated_at',
        'generate_cv_slug', 'protect_profile_role',
        'recalculate_form', 'refresh_nemesis_pairs')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.objid = p.oid AND d.deptype = 'e')
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', r.sig);
  END LOOP;
END $$;

-- 2. deny-all, server-only tables --------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'app_activity', 'club_join_requests', 'community_blocks', 'community_club_profiles',
    'community_comments', 'community_connection_approvals', 'community_connection_events',
    'community_connections', 'community_follows', 'community_guardian_events',
    'community_guardian_requests', 'community_messages', 'community_moderation_events',
    'community_passes', 'community_post_likes', 'community_posts', 'community_profiles',
    'community_reports', 'community_session_signups', 'community_sessions',
    'community_shortage_replies', 'community_shortages', 'enquiries',
    'guardian_consents', 'safeguarding_alert_deliveries', 'safeguarding_alerts',
    'safeguarding_contacts', 'scratch_card_task_progress', 'scratch_card_tasks',
    'community_notifications', 'game_plays']
  LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
      EXECUTE format('COMMENT ON TABLE public.%I IS %L', t,
        'Server-only. RLS on, no policy for browser roles (deny-all). Accessed only with the service-role key after the route checks the caller.');
    END IF;
  END LOOP;
END $$;

-- 3. owner-only reads on two tables -------------------------------------------
GRANT SELECT ON public.community_notifications, public.game_plays TO authenticated;

DROP POLICY IF EXISTS community_notifications_owner_select ON public.community_notifications;
CREATE POLICY community_notifications_owner_select ON public.community_notifications
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS game_plays_owner_select ON public.game_plays;
CREATE POLICY game_plays_owner_select ON public.game_plays
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

COMMENT ON TABLE public.community_notifications IS
  'Owner can SELECT own rows. Writes are server-only (service-role key).';
COMMENT ON TABLE public.game_plays IS
  'Owner can SELECT own rows. Writes are server-only (service-role key).';

-- 4. admin-only SECURITY DEFINER functions -------------------------------------
REVOKE EXECUTE ON FUNCTION public.checkout_volunteer_shift(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_volunteer_no_show(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.checkout_volunteer_shift(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_volunteer_no_show(uuid) TO service_role;
