-- Wellness data boundaries against real Postgres. The age restriction on Wellness and Coach AI is enforced in the
-- application server (lib/safeguarding/adult-features.ts). These assertions cover what the database itself does:
-- own-only row access, no stranger or coach reading, and a coach summary that never includes an under-18.
-- People already in the fixture: 2222 adult player, 3333 junior (club mark), 4444 stranger, aaaaaaaa-1111 coach (Home CC).
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

INSERT INTO public.wellness_readiness (user_id, club_id, check_date, sleep, mood, soreness, stress) VALUES
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 3, 3, 3, 3),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE - 1, 4, 4, 2, 2),
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 2, 2, 4, 4),
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE - 1, 3, 2, 4, 4);
INSERT INTO public.wellness_share_consent (user_id, club_id, share_readiness, agreed_at) VALUES
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, now()),
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, now());

-- A stranger reads nothing of either person
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.wellness_readiness) <> 0 THEN RAISE EXCEPTION 'a stranger can read wellness rows'; END IF;
  IF (SELECT COUNT(*) FROM public.wellness_share_consent) <> 0 THEN RAISE EXCEPTION 'a stranger can read wellness consent rows'; END IF;
END $$;

-- A club coach has no table access, and the summary leaves the junior out even with sharing switched on
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
DO $$
DECLARE r jsonb;
BEGIN
  IF (SELECT COUNT(*) FROM public.wellness_readiness) <> 0 THEN RAISE EXCEPTION 'a coach can read wellness rows directly'; END IF;
  r := get_consented_readiness('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 7);
  IF r::text LIKE '%33333333-3333-3333-3333-333333333333%' THEN RAISE EXCEPTION 'the coach summary includes an under-18'; END IF;
  IF r::text NOT LIKE '%22222222-2222-2222-2222-222222222222%' THEN RAISE EXCEPTION 'the coach summary lost the consenting adult'; END IF;
END $$;

-- A person writes only their own rows
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.wellness_readiness (user_id, check_date, sleep, mood, soreness, stress)
    VALUES ('33333333-3333-3333-3333-333333333333', CURRENT_DATE - 5, 3, 3, 3, 3);
    RAISE EXCEPTION 'wrote a row for someone else';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN NULL; END;
  IF (SELECT COUNT(*) FROM public.wellness_readiness WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 0 THEN
    RAISE EXCEPTION 'an adult can read a junior''s wellness rows';
  END IF;
END $$;

-- ── Direct database API access (a signed-in session using the anon key and its own token, no application routes) ──
-- Migration 20261228000001 adds a restrictive "adults only" policy to the Wellness and Coach AI tables. People:
--   2222  adult, date of birth known                       -> allowed
--   3333  junior (club mark and date of birth 2014)         -> refused, historical rows hidden but kept
--   7777  under 18 by date of birth, club has NOT marked    -> refused
--   8888  club marked junior, date of birth shows 18+       -> refused (one junior mark wins)
--   dddd  no date of birth, no club                         -> refused (unknown age is not evidence of adulthood)
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
-- This harness has no Supabase default privileges, so authenticated only holds SELECT here. Supabase grants full table
-- privileges to authenticated on public tables by default, and nothing in the migrations revokes them from these seven
-- tables, so production is assumed to match what is granted below. The owner confirms with the query in
-- JUNIOR_ACCESS_SECURITY_QA.md. Without this grant the write assertions below would pass for the wrong reason.
GRANT INSERT, UPDATE, DELETE ON public.wellness_readiness, public.wellness_checklist_ticks, public.wellness_routines,
  public.wellness_recovery, public.wellness_share_consent, public.wellbeing_checkins, public.ai_conversations TO authenticated;
INSERT INTO auth.users (id, email) VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'unknown-age@club.test');
INSERT INTO public.wellness_readiness (user_id, club_id, check_date, sleep, mood, soreness, stress) VALUES
  ('77777777-7777-7777-7777-777777777777', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE - 3, 3, 3, 3, 3);
INSERT INTO public.ai_conversations (user_id, messages) VALUES
  ('33333333-3333-3333-3333-333333333333', '[{"role":"user","content":"historical"}]'::jsonb),
  ('22222222-2222-2222-2222-222222222222', '[{"role":"user","content":"adult"}]'::jsonb);
INSERT INTO public.wellbeing_checkins (user_id, club_id, check_week, physical_rating, mental_rating) VALUES
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE - 14, 3, 3),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE - 14, 4, 4);

CREATE OR REPLACE FUNCTION pg_temp.try_as(p_user uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $f$
DECLARE n bigint;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', p_user::text, false);
  EXECUTE 'SET LOCAL ROLE authenticated';
  EXECUTE p_sql;
  GET DIAGNOSTICS n = ROW_COUNT;
  EXECUTE 'RESET ROLE';
  RETURN 'ok:' || n;
EXCEPTION WHEN insufficient_privilege THEN
  RESET ROLE;
  RETURN 'denied';
END $f$;

DO $$
DECLARE
  tables text[] := ARRAY['wellness_readiness', 'ai_conversations', 'wellbeing_checkins', 'wellness_routines', 'wellness_recovery', 'wellness_share_consent', 'wellness_checklist_ticks'];
  refused uuid[] := ARRAY['33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777777', '88888888-8888-8888-8888-888888888888', 'dddddddd-dddd-dddd-dddd-dddddddddddd']::uuid[];
  who uuid; t text; r text;
BEGIN
  FOREACH who IN ARRAY refused LOOP
    FOREACH t IN ARRAY tables LOOP
      -- read: nothing comes back
      r := pg_temp.try_as(who, format('SELECT * FROM public.%I', t));
      IF r <> 'ok:0' THEN RAISE EXCEPTION '% can read % directly (%)', who, t, r; END IF;
      -- change or remove: no row is touched
      IF t = 'wellness_readiness' THEN r := pg_temp.try_as(who, 'UPDATE public.wellness_readiness SET mood = 1');
      ELSIF t = 'ai_conversations' THEN r := pg_temp.try_as(who, 'UPDATE public.ai_conversations SET messages = ''[]''::jsonb');
      ELSIF t = 'wellbeing_checkins' THEN r := pg_temp.try_as(who, 'UPDATE public.wellbeing_checkins SET mental_rating = 1');
      ELSE r := pg_temp.try_as(who, format('DELETE FROM public.%I', t)); END IF;
      IF r <> 'ok:0' THEN RAISE EXCEPTION '% changed % directly (%)', who, t, r; END IF;
    END LOOP;
    -- create
    r := pg_temp.try_as(who, format('INSERT INTO public.wellness_readiness (user_id, check_date, sleep, mood, soreness, stress) VALUES (%L, CURRENT_DATE - 9, 3, 3, 3, 3)', who));
    IF r <> 'denied' THEN RAISE EXCEPTION '% created a wellness row directly (%)', who, r; END IF;
    r := pg_temp.try_as(who, format('INSERT INTO public.ai_conversations (user_id, messages) VALUES (%L, ''[]''::jsonb)', who));
    IF r <> 'denied' THEN RAISE EXCEPTION '% created a Coach AI conversation directly (%)', who, r; END IF;
    r := pg_temp.try_as(who, format('INSERT INTO public.wellbeing_checkins (user_id, club_id, check_week, physical_rating, mental_rating) VALUES (%L, ''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'', CURRENT_DATE - 21, 3, 3)', who));
    IF r <> 'denied' THEN RAISE EXCEPTION '% created a wellbeing check-in directly (%)', who, r; END IF;
  END LOOP;
END $$;

-- The adult keeps full own-row access through the same database path
DO $$
DECLARE r text;
BEGIN
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'SELECT * FROM public.wellness_readiness');
  IF r <> 'ok:2' THEN RAISE EXCEPTION 'the adult lost read access to their own wellness rows (%)', r; END IF;
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'SELECT * FROM public.ai_conversations');
  IF r <> 'ok:1' THEN RAISE EXCEPTION 'the adult lost read access to their own Coach AI conversations (%)', r; END IF;
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'SELECT * FROM public.wellbeing_checkins');
  IF r <> 'ok:1' THEN RAISE EXCEPTION 'the adult lost read access to their own check-ins (%)', r; END IF;
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'INSERT INTO public.wellness_readiness (user_id, check_date, sleep, mood, soreness, stress) VALUES (''22222222-2222-2222-2222-222222222222'', CURRENT_DATE - 8, 3, 3, 3, 3)');
  IF r <> 'ok:1' THEN RAISE EXCEPTION 'the adult cannot write their own wellness row (%)', r; END IF;
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'UPDATE public.wellness_readiness SET mood = 5 WHERE check_date = CURRENT_DATE - 8');
  IF r <> 'ok:1' THEN RAISE EXCEPTION 'the adult cannot change their own wellness row (%)', r; END IF;
  -- an adult still cannot touch someone else's rows
  r := pg_temp.try_as('22222222-2222-2222-2222-222222222222', 'SELECT * FROM public.ai_conversations WHERE user_id = ''33333333-3333-3333-3333-333333333333''');
  IF r <> 'ok:0' THEN RAISE EXCEPTION 'an adult can read a junior''s Coach AI conversation (%)', r; END IF;
END $$;

-- Nothing was deleted: the junior's historical rows are still there for the service role and safeguarding staff
RESET ROLE;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.wellness_readiness WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 2 THEN RAISE EXCEPTION 'historical junior wellness rows were lost'; END IF;
  IF (SELECT COUNT(*) FROM public.ai_conversations WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 1 THEN RAISE EXCEPTION 'a historical junior Coach AI conversation was lost'; END IF;
  IF (SELECT COUNT(*) FROM public.wellbeing_checkins WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 1 THEN RAISE EXCEPTION 'a historical junior check-in was lost'; END IF;
  -- the coach summary function (definer) still leaves the junior out and keeps the consenting adult
  IF public.is_adult_for_features('22222222-2222-2222-2222-222222222222') IS NOT TRUE THEN RAISE EXCEPTION 'the adult is not eligible'; END IF;
  IF public.is_adult_for_features('33333333-3333-3333-3333-333333333333') IS NOT FALSE THEN RAISE EXCEPTION 'the junior is eligible'; END IF;
  IF public.is_adult_for_features('dddddddd-dddd-dddd-dddd-dddddddddddd') IS NOT FALSE THEN RAISE EXCEPTION 'an unknown age is eligible'; END IF;
END $$;

-- Remove what this file added so later assertions see the original fixture
DELETE FROM public.wellness_readiness WHERE check_date IN (CURRENT_DATE - 8, CURRENT_DATE - 3);
DELETE FROM public.ai_conversations;
DELETE FROM public.wellbeing_checkins;
DELETE FROM auth.users WHERE id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
REVOKE INSERT, UPDATE, DELETE ON public.wellness_readiness, public.wellness_checklist_ticks, public.wellness_routines,
  public.wellness_recovery, public.wellness_share_consent, public.wellbeing_checkins, public.ai_conversations FROM authenticated;
SELECT set_config('request.jwt.claim.sub', '', false);
