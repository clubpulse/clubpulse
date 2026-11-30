-- Access rules added by 20261130000002_rls_hardening.sql. Runs after action-baseline-rls.sql.
-- People (from view-rls.sql): 1111 adult, 2222 club mate, 3333 junior, 4444 stranger (other club), 5555 club admin.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

INSERT INTO public.community_notifications (user_id, kind, title) VALUES
  ('11111111-1111-1111-1111-111111111111', 'message', 'for 1111'),
  ('22222222-2222-2222-2222-222222222222', 'message', 'for 2222'),
  ('33333333-3333-3333-3333-333333333333', 'message', 'for the junior');
INSERT INTO public.game_plays (user_id, club_id, game, play_date)
  SELECT u, (SELECT id FROM public.clubs ORDER BY id LIMIT 1), 'quiz', CURRENT_DATE
  FROM unnest(ARRAY['11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333']::uuid[]) u;

-- Every deny-all table: RLS on, and no browser role can read or write it.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['app_activity','club_join_requests','community_blocks','community_club_profiles','community_comments',
    'community_connection_approvals','community_connection_events','community_connections','community_follows','community_guardian_events',
    'community_guardian_requests','community_messages','community_moderation_events','community_passes','community_post_likes','community_posts',
    'community_profiles','community_reports','community_session_signups','community_sessions','community_shortage_replies','community_shortages',
    'enquiries','guardian_consents','safeguarding_alert_deliveries','safeguarding_alerts','safeguarding_contacts','scratch_card_task_progress','scratch_card_tasks']
  LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = ('public.' || t)::regclass) THEN RAISE EXCEPTION '% has RLS off', t; END IF;
    IF has_table_privilege('anon', 'public.' || t, 'SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'anon has a grant on %', t; END IF;
    IF has_table_privilege('authenticated', 'public.' || t, 'SELECT') OR has_table_privilege('authenticated', 'public.' || t, 'INSERT')
       OR has_table_privilege('authenticated', 'public.' || t, 'UPDATE') OR has_table_privilege('authenticated', 'public.' || t, 'DELETE')
    THEN RAISE EXCEPTION 'signed-in users have a grant on %', t; END IF;
    IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = t) THEN RAISE EXCEPTION '% should have no policy', t; END IF;
  END LOOP;
END $$;

-- Owner-only reads on notifications and game plays; no browser writes.
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.community_notifications) <> 1 THEN RAISE EXCEPTION 'a player should see only their own notifications'; END IF;
  IF (SELECT COUNT(*) FROM public.game_plays) <> 1 THEN RAISE EXCEPTION 'a player should see only their own game plays'; END IF;
  BEGIN
    INSERT INTO public.community_notifications (user_id, kind, title) VALUES ('11111111-1111-1111-1111-111111111111', 'message', 'self-made');
    RAISE EXCEPTION 'a player wrote a notification';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE public.game_plays SET amount = 999;
    RAISE EXCEPTION 'a player edited a game play';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

-- The junior and a stranger see only their own, and nothing of the adult's.
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.community_notifications WHERE user_id <> '33333333-3333-3333-3333-333333333333') <> 0 THEN RAISE EXCEPTION 'junior saw another user''s notification'; END IF;
  IF (SELECT COUNT(*) FROM public.game_plays WHERE user_id <> '33333333-3333-3333-3333-333333333333') <> 0 THEN RAISE EXCEPTION 'junior saw another user''s game play'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.community_notifications) <> 0 THEN RAISE EXCEPTION 'stranger saw notifications'; END IF;
  IF (SELECT COUNT(*) FROM public.game_plays) <> 0 THEN RAISE EXCEPTION 'stranger saw game plays'; END IF;
END $$;

-- Admin-only definer functions are not callable by browser roles; the service role can.
RESET ROLE;
DO $$
BEGIN
  IF has_function_privilege('authenticated', 'public.checkout_volunteer_shift(uuid,text)', 'EXECUTE') THEN RAISE EXCEPTION 'authenticated can check out volunteer shifts'; END IF;
  IF has_function_privilege('anon', 'public.mark_volunteer_no_show(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'anon can mark no-shows'; END IF;
  IF has_function_privilege('authenticated', 'public.mark_volunteer_no_show(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'authenticated can mark no-shows'; END IF;
  IF NOT has_function_privilege('service_role', 'public.mark_volunteer_no_show(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'service role lost mark_volunteer_no_show'; END IF;
END $$;

-- No function of ours is left without a fixed search_path (extension functions excluded).
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(p.proname, ', ') INTO bad
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')
    AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) c WHERE c LIKE 'search_path=%');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'functions without search_path: %', bad; END IF;
END $$;
