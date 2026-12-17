-- Academy v1: the pass rule, the level lock, guardian consent, and who can read a clip or analysis result.
-- 1111 adult player, 2222 other player, 4444 unrelated coach, 6666 linked coach (squad).
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

INSERT INTO public.academy_squads (id, coach_id, name) VALUES ('c0c0c0c0-0000-0000-0000-000000000001', '66666666-6666-6666-6666-666666666666', 'Test squad')
  ON CONFLICT DO NOTHING;
INSERT INTO public.academy_squad_members (squad_id, player_id) VALUES ('c0c0c0c0-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111')
  ON CONFLICT DO NOTHING;

-- Pass rule and lock (server writes as the table owner here, the trigger applies either way)
DO $$
DECLARE r record;
BEGIN
  IF (SELECT COUNT(*) FROM academy_lessons) <> 60 THEN RAISE EXCEPTION 'expected 60 lessons'; END IF;
  IF (SELECT COUNT(*) FROM academy_lessons WHERE written) <> 20 THEN RAISE EXCEPTION 'expected 20 written lessons'; END IF;

  INSERT INTO academy_lesson_progress (player_id, lesson_id, theory_done, practical_done, score)
  VALUES ('11111111-1111-1111-1111-111111111111', 'academy.foundation.batting.L1', true, true, 69);
  SELECT * INTO r FROM academy_lesson_progress WHERE player_id = '11111111-1111-1111-1111-111111111111' AND lesson_id = 'academy.foundation.batting.L1';
  IF r.passed THEN RAISE EXCEPTION '69 must not pass'; END IF;

  UPDATE academy_lesson_progress SET score = 70 WHERE player_id = '11111111-1111-1111-1111-111111111111' AND lesson_id = 'academy.foundation.batting.L1';
  SELECT * INTO r FROM academy_lesson_progress WHERE player_id = '11111111-1111-1111-1111-111111111111' AND lesson_id = 'academy.foundation.batting.L1';
  IF NOT r.passed OR r.passed_at IS NULL THEN RAISE EXCEPTION '70 with both parts done must pass'; END IF;

  -- a worse retry keeps the best score and the pass
  UPDATE academy_lesson_progress SET score = 20, attempts = attempts + 1 WHERE player_id = '11111111-1111-1111-1111-111111111111' AND lesson_id = 'academy.foundation.batting.L1';
  SELECT * INTO r FROM academy_lesson_progress WHERE player_id = '11111111-1111-1111-1111-111111111111' AND lesson_id = 'academy.foundation.batting.L1';
  IF r.score <> 70 OR NOT r.passed THEN RAISE EXCEPTION 'best attempt must be kept'; END IF;

  -- 95 without the practical is not a pass
  INSERT INTO academy_lesson_progress (player_id, lesson_id, theory_done, practical_done, score)
  VALUES ('11111111-1111-1111-1111-111111111111', 'academy.foundation.batting.L2', true, false, 95);
  IF (SELECT passed FROM academy_lesson_progress WHERE lesson_id = 'academy.foundation.batting.L2' AND player_id = '11111111-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'practical not done must not pass';
  END IF;

  -- Club is locked and its lessons are placeholders
  IF academy_level_unlocked('11111111-1111-1111-1111-111111111111', 'club') THEN RAISE EXCEPTION 'club must be locked'; END IF;
  BEGIN
    INSERT INTO academy_lesson_progress (player_id, lesson_id, theory_done) VALUES ('11111111-1111-1111-1111-111111111111', 'academy.club.batting.L1', true);
    RAISE EXCEPTION 'wrote into a locked level';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

-- Pass every Foundation lesson for 2222: Club opens, Performance stays shut
INSERT INTO academy_lesson_progress (player_id, lesson_id, theory_done, practical_done, score)
SELECT '22222222-2222-2222-2222-222222222222', lesson_id, true, true, 70 FROM academy_lessons WHERE level = 'foundation';
DO $$
BEGIN
  IF NOT academy_level_unlocked('22222222-2222-2222-2222-222222222222', 'club') THEN RAISE EXCEPTION 'club must open after Foundation'; END IF;
  IF academy_level_unlocked('22222222-2222-2222-2222-222222222222', 'performance') THEN RAISE EXCEPTION 'performance must stay locked'; END IF;
END $$;

-- Progress is private to the player and the linked coach
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM academy_lesson_progress WHERE player_id = '11111111-1111-1111-1111-111111111111') <> 0 THEN RAISE EXCEPTION 'a player read another player progress'; END IF;
  BEGIN
    UPDATE academy_lesson_progress SET score = 100 WHERE player_id = '22222222-2222-2222-2222-222222222222';
    RAISE EXCEPTION 'a signed-in player edited progress';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    INSERT INTO junior_film_consents (player_id, guardian_name, guardian_contact, method) VALUES ('22222222-2222-2222-2222-222222222222', 'Self Consent', 'me', 'on_device');
    RAISE EXCEPTION 'a signed-in player wrote their own guardian consent';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- Guardian consent: server writes it, the child reads it, the table keeps one active row per player
INSERT INTO junior_film_consents (player_id, guardian_name, guardian_contact, method) VALUES ('33333333-3333-3333-3333-333333333333', 'Pat Guardian', 'pat@example.test', 'on_device');
DO $$
BEGIN
  BEGIN
    INSERT INTO junior_film_consents (player_id, guardian_name, guardian_contact, method) VALUES ('33333333-3333-3333-3333-333333333333', 'Pat Again', 'pat@example.test', 'on_device');
    RAISE EXCEPTION 'two active consents';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
SET ROLE authenticated;
DO $$ BEGIN IF (SELECT COUNT(*) FROM junior_film_consents) <> 1 THEN RAISE EXCEPTION 'the junior must see their own consent row only'; END IF; END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
SET ROLE authenticated;
DO $$ BEGIN IF (SELECT COUNT(*) FROM junior_film_consents) <> 0 THEN RAISE EXCEPTION 'a stranger read a guardian consent'; END IF; END $$;
RESET ROLE;

-- Analysis types
INSERT INTO public.analysis_results (user_id, analysis_type, result_json, lesson_id, score)
VALUES ('11111111-1111-1111-1111-111111111111', 'throw', '{}', 'academy.foundation.fielding.L4', 82),
       ('11111111-1111-1111-1111-111111111111', 'catch', '{}', 'academy.foundation.fielding.L3', 74),
       ('11111111-1111-1111-1111-111111111111', 'ground_fielding', '{}', 'academy.foundation.fielding.L2', 66);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.analysis_results (user_id, analysis_type, result_json) VALUES ('11111111-1111-1111-1111-111111111111', 'bogus', '{}');
    RAISE EXCEPTION 'unknown analysis type accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 6666 owns the squad above. Linked-coach reads require a real coach, which this fixture's membership was not.
UPDATE public.club_members SET role = 'coach'
WHERE user_id = '66666666-6666-6666-6666-666666666666' AND is_active IS TRUE;

-- Clips and analysis results: other player no, linked coach yes, unrelated coach no
INSERT INTO storage.objects (bucket_id, name) VALUES
  ('session-videos', '11111111-1111-1111-1111-111111111111/1700000000009/clip-acad.webm'),
  ('net-lab-clips', '11111111-1111-1111-1111-111111111111/1700000000009/clip-acad.webm');

SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE '11111111-%/1700000000009/%') <> 0 THEN RAISE EXCEPTION 'another player read a clip'; END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 0 THEN RAISE EXCEPTION 'another player read an analysis result'; END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE '11111111-%/1700000000009/%') <> 0 THEN RAISE EXCEPTION 'an unrelated coach read a clip'; END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 0 THEN RAISE EXCEPTION 'an unrelated coach read an analysis result'; END IF;
  IF (SELECT COUNT(*) FROM academy_lesson_progress WHERE player_id = '11111111-1111-1111-1111-111111111111') <> 0 THEN RAISE EXCEPTION 'an unrelated coach read progress'; END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'session-videos' AND name LIKE '11111111-%/1700000000009/%') <> 1 THEN RAISE EXCEPTION 'the linked coach could not read a session clip'; END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'net-lab-clips' AND name LIKE '11111111-%/1700000000009/%') <> 1 THEN RAISE EXCEPTION 'the linked coach could not read a net lab clip'; END IF;
  IF (SELECT COUNT(*) FROM public.analysis_results WHERE user_id = '11111111-1111-1111-1111-111111111111') <> 3 THEN RAISE EXCEPTION 'the linked coach could not read analysis results'; END IF;
  -- read only: the coach cannot write into the player's folder
  BEGIN
    INSERT INTO storage.objects (bucket_id, name) VALUES ('session-videos', '11111111-1111-1111-1111-111111111111/1700000000010/by-coach.webm');
    RAISE EXCEPTION 'the coach wrote into the player folder';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- anon reads none of it
SET ROLE anon;
DO $$
BEGIN
  BEGIN PERFORM 1 FROM academy_lesson_progress LIMIT 1; RAISE EXCEPTION 'anon read progress';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM 1 FROM junior_film_consents LIMIT 1; RAISE EXCEPTION 'anon read guardian consents';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- 20261216000002_icons_by_name: no stored emoji in the icon columns, and the award function writes plain text
DO $$
DECLARE
  v_pat TEXT := '[' || U&'\+002190' || '-' || U&'\+10FFFF' || ']';
BEGIN
  IF EXISTS (SELECT 1 FROM badges WHERE emoji ~ v_pat) THEN RAISE EXCEPTION 'a badge still stores an emoji'; END IF;
  IF EXISTS (SELECT 1 FROM sport_configs WHERE icon_emoji ~ v_pat) THEN RAISE EXCEPTION 'a sport still stores an emoji'; END IF;
  IF EXISTS (SELECT 1 FROM infamy_categories WHERE emoji ~ v_pat) THEN RAISE EXCEPTION 'an infamy category still stores an emoji'; END IF;
  IF (SELECT emoji FROM badges WHERE slug = 'first-match') <> 'cricket-bat-and-ball' THEN RAISE EXCEPTION 'badge icon was not converted to a name'; END IF;
  IF pg_get_functiondef('public.award_match_creds(uuid,uuid,integer,text)'::regprocedure) ~ v_pat THEN RAISE EXCEPTION 'award_match_creds still contains an emoji'; END IF;
  IF pg_get_functiondef('public.seed_infamy_categories(uuid)'::regprocedure) ~ v_pat THEN RAISE EXCEPTION 'seed_infamy_categories still contains an emoji'; END IF;
  IF has_function_privilege('anon', 'public.award_match_creds(uuid,uuid,integer,text)', 'EXECUTE') THEN RAISE EXCEPTION 'anon can run award_match_creds'; END IF;
END $$;

-- Under 13 uploads: a restrictive storage policy refuses a clip without an active guardian consent (3333 is 12, 1111 is an adult)
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
UPDATE public.profiles SET date_of_birth = (CURRENT_DATE - INTERVAL '12 years')::date WHERE id = '33333333-3333-3333-3333-333333333333';
UPDATE public.profiles SET date_of_birth = '1990-01-01' WHERE id = '11111111-1111-1111-1111-111111111111';
UPDATE public.junior_film_consents SET revoked_at = now() WHERE player_id = '33333333-3333-3333-3333-333333333333';
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
SET ROLE authenticated;
DO $$
DECLARE b text;
BEGIN
  FOREACH b IN ARRAY ARRAY['session-videos', 'net-lab-clips'] LOOP
    BEGIN
      INSERT INTO storage.objects (bucket_id, name) VALUES (b, '33333333-3333-3333-3333-333333333333/film-gate/clip.webm');
      RAISE EXCEPTION 'an under 13 without consent uploaded to %', b;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
END $$;
RESET ROLE;
INSERT INTO public.junior_film_consents (player_id, guardian_name, guardian_contact, method) VALUES ('33333333-3333-3333-3333-333333333333', 'Pat Guardian', 'pat@example.test', 'on_device');
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
SET ROLE authenticated;
DO $$ BEGIN
  INSERT INTO storage.objects (bucket_id, name) VALUES ('session-videos', '33333333-3333-3333-3333-333333333333/film-gate/clip.webm');
  DELETE FROM storage.objects WHERE name = '33333333-3333-3333-3333-333333333333/film-gate/clip.webm';
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$ BEGIN
  INSERT INTO storage.objects (bucket_id, name) VALUES ('session-videos', '11111111-1111-1111-1111-111111111111/film-gate/clip.webm');
  DELETE FROM storage.objects WHERE name = '11111111-1111-1111-1111-111111111111/film-gate/clip.webm';
END $$;
RESET ROLE;
