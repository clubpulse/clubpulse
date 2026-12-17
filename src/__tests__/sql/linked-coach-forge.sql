-- A client cannot forge a linked coach, and a linked coach of a junior needs a cleared DBS check.
-- People already in the fixture: 1111 adult, 2222 club mate (player), 3333 junior by date and club mark,
-- 4444 stranger, 6666 squad coach (role set to coach by academy-wellness-v1.sql), 7777 under 18 by date only,
-- 8888 club-marked junior with an adult date of birth, aaaaaaaa-1111 coach by club role.
-- Runs as the table owner except where it sets role to authenticated.

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

-- Column grants match the two client updates: a rating, and a coach confirming or cancelling.
DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.coaching_bookings', 'INSERT')
     OR has_table_privilege('authenticated', 'public.coaching_bookings', 'DELETE')
     OR has_table_privilege('anon', 'public.coaching_bookings', 'UPDATE') THEN
    RAISE EXCEPTION 'browser roles can still insert or delete bookings, or anon can update them';
  END IF;
  IF has_column_privilege('authenticated', 'public.coaching_bookings', 'player_user_id', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.coaching_bookings', 'coach_user_id', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.coaching_bookings', 'status', 'INSERT') THEN
    RAISE EXCEPTION 'a signed-in user can still write a booking identity column';
  END IF;
  IF NOT has_column_privilege('authenticated', 'public.coaching_bookings', 'player_rating', 'UPDATE')
     OR NOT has_column_privilege('authenticated', 'public.coaching_bookings', 'player_feedback', 'UPDATE')
     OR NOT has_column_privilege('authenticated', 'public.coaching_bookings', 'status', 'UPDATE')
     OR NOT has_column_privilege('authenticated', 'public.coaching_bookings', 'confirmed_at', 'UPDATE') THEN
    RAISE EXCEPTION 'the app lost the booking columns it updates from the client';
  END IF;
  IF NOT has_table_privilege('service_role', 'public.coaching_bookings', 'UPDATE')
     OR NOT has_table_privilege('service_role', 'public.academy_squads', 'INSERT')
     OR NOT has_table_privilege('service_role', 'public.academy_squad_members', 'INSERT') THEN
    RAISE EXCEPTION 'the service role lost the writes the server uses';
  END IF;
  IF has_table_privilege('authenticated', 'public.academy_squads', 'INSERT')
     OR has_table_privilege('authenticated', 'public.academy_squad_members', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.user_roles', 'INSERT') THEN
    RAISE EXCEPTION 'a signed-in user can still write squads or roles';
  END IF;
END $$;

INSERT INTO public.coaching_listings (id, coach_user_id, club_id, title, coaching_type, scores_cost)
VALUES (
  'b0b0b0b0-0000-0000-0000-0000000000b1',
  'aaaaaaaa-1111-1111-1111-111111111111',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Net session', 'batting', 0
);

INSERT INTO public.coaching_bookings (id, listing_id, player_user_id, coach_user_id, club_id, session_date, status)
VALUES
  ('b0b0b0b0-0000-0000-0000-0000000000c1', 'b0b0b0b0-0000-0000-0000-0000000000b1', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'pending'),
  ('b0b0b0b0-0000-0000-0000-0000000000c2', 'b0b0b0b0-0000-0000-0000-0000000000b1', '44444444-4444-4444-4444-444444444444', 'aaaaaaaa-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed'),
  ('b0b0b0b0-0000-0000-0000-0000000000c3', 'b0b0b0b0-0000-0000-0000-0000000000b1', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'completed'),
  ('b0b0b0b0-0000-0000-0000-0000000000c4', 'b0b0b0b0-0000-0000-0000-0000000000b1', '33333333-3333-3333-3333-333333333333', 'aaaaaaaa-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed'),
  ('b0b0b0b0-0000-0000-0000-0000000000c5', 'b0b0b0b0-0000-0000-0000-0000000000b1', '88888888-8888-8888-8888-888888888888', 'aaaaaaaa-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed'),
  ('b0b0b0b0-0000-0000-0000-0000000000c6', 'b0b0b0b0-0000-0000-0000-0000000000b1', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed');

INSERT INTO public.analysis_results (user_id, analysis_type, result_json)
VALUES
  ('33333333-3333-3333-3333-333333333333', 'pose', '{"n":1}'),
  ('88888888-8888-8888-8888-888888888888', 'pose', '{"n":1}');
INSERT INTO storage.objects (bucket_id, name) VALUES
  ('session-videos', '33333333-3333-3333-3333-333333333333/linked-coach/clip.webm'),
  ('net-lab-clips', '33333333-3333-3333-3333-333333333333/linked-coach/clip.webm');

-- The coach confirms their own pending booking. The player cannot.
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
UPDATE public.coaching_bookings
SET status = 'confirmed', confirmed_at = now()
WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c1';
RESET ROLE;

DO $$
BEGIN
  IF (SELECT status FROM public.coaching_bookings WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c1') IS DISTINCT FROM 'confirmed' THEN
    RAISE EXCEPTION 'a coach could not confirm their booking';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    UPDATE public.coaching_bookings SET status = 'confirmed' WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c3';
    RAISE EXCEPTION 'a player confirmed their own booking';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE public.coaching_bookings SET player_rating = 5, player_feedback = 'Clear' WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c3';
END $$;
RESET ROLE;

DO $$
BEGIN
  IF (SELECT player_rating FROM public.coaching_bookings WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c3') IS DISTINCT FROM 5 THEN
    RAISE EXCEPTION 'a player could not rate a completed session';
  END IF;
END $$;

-- Repointing the booking is refused, including after the identity columns are granted back.
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    UPDATE public.coaching_bookings
    SET player_user_id = '33333333-3333-3333-3333-333333333333', status = 'confirmed'
    WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c2';
    RAISE EXCEPTION 'a coach rewrote player_user_id with the column grant removed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
GRANT UPDATE (player_user_id, coach_user_id) ON public.coaching_bookings TO authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    UPDATE public.coaching_bookings
    SET player_user_id = '77777777-7777-7777-7777-777777777777', status = 'confirmed'
    WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c2';
    RAISE EXCEPTION 'a coach rewrote player_user_id';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    UPDATE public.coaching_bookings
    SET coach_user_id = '11111111-1111-1111-1111-111111111111'
    WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c3';
    RAISE EXCEPTION 'a player rewrote coach_user_id';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.coaching_bookings (listing_id, player_user_id, coach_user_id, club_id, session_date, status)
    VALUES (
      'b0b0b0b0-0000-0000-0000-0000000000b1',
      '33333333-3333-3333-3333-333333333333',
      '11111111-1111-1111-1111-111111111111',
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      CURRENT_DATE,
      'confirmed'
    );
    RAISE EXCEPTION 'a signed-in user inserted a booking';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
REVOKE UPDATE (player_user_id, coach_user_id) ON public.coaching_bookings FROM authenticated;

DO $$
BEGIN
  IF (SELECT player_user_id FROM public.coaching_bookings WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c2')
     IS DISTINCT FROM '44444444-4444-4444-4444-444444444444' THEN
    RAISE EXCEPTION 'player_user_id changed';
  END IF;
  IF (SELECT coach_user_id FROM public.coaching_bookings WHERE id = 'b0b0b0b0-0000-0000-0000-0000000000c3')
     IS DISTINCT FROM 'aaaaaaaa-1111-1111-1111-111111111111' THEN
    RAISE EXCEPTION 'coach_user_id changed';
  END IF;
END $$;

-- Booking still goes through the definer functions.
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SET ROLE authenticated;
DO $$
DECLARE r jsonb;
BEGIN
  r := public.book_coaching_session('b0b0b0b0-0000-0000-0000-0000000000b1', CURRENT_DATE, '10:00');
  IF COALESCE(r->>'ok', 'false') <> 'true' THEN RAISE EXCEPTION 'book_coaching_session failed: %', r; END IF;
END $$;
RESET ROLE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.coaching_bookings
    WHERE player_user_id = '22222222-2222-2222-2222-222222222222'
      AND coach_user_id = 'aaaaaaaa-1111-1111-1111-111111111111'
      AND status = 'pending'
  ) THEN RAISE EXCEPTION 'the booking function did not create a pending row'; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
DECLARE r jsonb; bid uuid;
BEGIN
  SELECT id INTO bid FROM public.coaching_bookings
  WHERE player_user_id = '22222222-2222-2222-2222-222222222222' AND status = 'pending'
  ORDER BY booked_at DESC LIMIT 1;
  r := public.complete_coaching_session(bid, 'Done');
  IF COALESCE(r->>'ok', 'false') <> 'true' THEN RAISE EXCEPTION 'complete_coaching_session failed: %', r; END IF;
END $$;
RESET ROLE;

-- Squad rows have no write policy, and a client trigger refuses user_roles. Put the insert grant back so
-- neither of those is hiding behind a missing privilege.
GRANT INSERT ON public.academy_squads, public.academy_squad_members, public.user_roles TO authenticated;
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
SET ROLE authenticated;
DO $$
DECLARE sid uuid;
BEGIN
  BEGIN
    INSERT INTO public.academy_squads (coach_id, name) VALUES ('44444444-4444-4444-4444-444444444444', 'Forged') RETURNING id INTO sid;
    RAISE EXCEPTION 'a signed-in user created a squad';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.academy_squad_members (squad_id, player_id)
    VALUES ('c0c0c0c0-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333');
    RAISE EXCEPTION 'a signed-in user added a squad member';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.user_roles (user_id, role) VALUES ('44444444-4444-4444-4444-444444444444', 'coach');
    RAISE EXCEPTION 'a signed-in user gave themselves coach';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
REVOKE INSERT ON public.academy_squads, public.academy_squad_members, public.user_roles FROM authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.academy_squads WHERE coach_id = '44444444-4444-4444-4444-444444444444') THEN
    RAISE EXCEPTION 'a forged squad remains';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = '44444444-4444-4444-4444-444444444444' AND role::text = 'coach'
  ) THEN RAISE EXCEPTION 'a forged coach role remains'; END IF;
  IF NOT public.is_real_coach('aaaaaaaa-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'a club coach is not a real coach';
  END IF;
  IF public.is_real_coach('22222222-2222-2222-2222-222222222222') THEN
    RAISE EXCEPTION 'a player counted as a coach';
  END IF;
END $$;

-- Reads: a real coach sees an adult without a DBS check, and a junior only with a cleared one.
-- A confirmed booking is not enough when the coach_user_id is not a coach.
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 0 THEN
    RAISE EXCEPTION 'a non-coach with a confirmed booking read analysis';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 3 THEN
    RAISE EXCEPTION 'a real coach could not read an adult player';
  END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 0 THEN
    RAISE EXCEPTION 'a coach without DBS read a junior';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE '33333333-%/linked-coach/%') <> 0 THEN
    RAISE EXCEPTION 'a coach without DBS read a junior clip';
  END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '88888888-8888-8888-8888-888888888888') <> 0 THEN
    RAISE EXCEPTION 'a coach without DBS read a club-marked junior';
  END IF;
END $$;
RESET ROLE;

INSERT INTO public.dbs_checks (club_id, user_id, check_type, status, expiry_date)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaaa-1111-1111-1111-111111111111', 'basic', 'valid', NULL);

DO $$
BEGIN
  IF NOT public.coach_dbs_cleared('aaaaaaaa-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'a valid DBS with no expiry was not cleared';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 1 THEN
    RAISE EXCEPTION 'a coach with a cleared DBS could not read a junior';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'session-videos' AND name LIKE '33333333-%/linked-coach/%') <> 1 THEN
    RAISE EXCEPTION 'a coach with a cleared DBS could not read a session clip';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'net-lab-clips' AND name LIKE '33333333-%/linked-coach/%') <> 1 THEN
    RAISE EXCEPTION 'a coach with a cleared DBS could not read a net lab clip';
  END IF;
END $$;
RESET ROLE;

UPDATE public.dbs_checks SET expiry_date = CURRENT_DATE - 1
WHERE user_id = 'aaaaaaaa-1111-1111-1111-111111111111' AND check_type = 'basic';

DO $$
BEGIN
  IF public.coach_dbs_cleared('aaaaaaaa-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'an expired DBS counted as cleared';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '33333333-3333-3333-3333-333333333333') <> 0 THEN
    RAISE EXCEPTION 'an expired DBS still opened a junior';
  END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 3 THEN
    RAISE EXCEPTION 'an expired DBS blocked an adult player';
  END IF;
END $$;
RESET ROLE;

-- age_years and an unknown age. Restored before the file ends.
UPDATE public.profiles SET date_of_birth = NULL, age_years = 16 WHERE id = '99999999-9999-9999-9999-999999999999';
DO $$
BEGIN
  IF NOT public.profile_is_under_18('99999999-9999-9999-9999-999999999999') THEN
    RAISE EXCEPTION 'age_years under 18 was treated as an adult';
  END IF;
  IF NOT public.profile_is_under_18('77777777-7777-7777-7777-777777777777') THEN
    RAISE EXCEPTION 'a date of birth under 18 was ignored';
  END IF;
  IF NOT public.profile_is_under_18('88888888-8888-8888-8888-888888888888') THEN
    RAISE EXCEPTION 'a club junior mark did not win over an adult date of birth';
  END IF;
  IF public.profile_is_under_18('11111111-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'an adult was treated as under 18';
  END IF;
END $$;
UPDATE public.profiles SET date_of_birth = DATE '1980-09-09', age_years = NULL WHERE id = '99999999-9999-9999-9999-999999999999';
RESET ROLE;
