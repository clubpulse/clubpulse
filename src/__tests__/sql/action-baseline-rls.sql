-- Who can read and write the action baseline tables. Runs after view-rls.sql, which sets up the people:
-- 1111 adult, 2222 mate, 3333 junior, 4444 stranger (other club), 5555 club admin, aaaaaaaa-1111 coach (Home CC).
RESET ROLE;

INSERT INTO public.action_baselines (id, user_id, hand, shared_with_coach, summary) VALUES
  ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'right', true,  '{"n":1}'),
  ('b2222222-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'right', false, '{"n":2}'),
  ('b3333333-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'right', true,  '{"n":3}'),
  ('b4444444-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', 'right', true,  '{"n":4}');

INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES
  ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":1}'),
  ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":2}'),
  ('b2222222-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', '{"c":3}'),
  ('b3333333-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', '{"c":4}'),
  ('b4444444-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', '{"c":5}');

-- Grants, as the owner.
DO $$
BEGIN
  IF has_table_privilege('anon', 'public.action_baselines', 'SELECT') THEN RAISE EXCEPTION 'anon can read action_baselines'; END IF;
  IF has_table_privilege('anon', 'public.action_baseline_clips', 'SELECT') THEN RAISE EXCEPTION 'anon can read action_baseline_clips'; END IF;
  IF has_function_privilege('anon', 'public.coach_can_view_action_baseline(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'anon can run the coach check'; END IF;
  IF has_table_privilege('authenticated', 'public.action_baseline_clips', 'UPDATE') THEN RAISE EXCEPTION 'clips can be edited in place'; END IF;
END $$;

-- The player sees only their own.
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baselines) <> 1 THEN RAISE EXCEPTION 'player should see exactly their own baseline'; END IF;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips) <> 2 THEN RAISE EXCEPTION 'player should see exactly their own clips'; END IF;
  BEGIN
    INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES ('b2222222-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '{}');
    RAISE EXCEPTION 'player added a clip to someone else''s baseline';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    INSERT INTO public.action_baselines (user_id, hand) VALUES ('22222222-2222-2222-2222-222222222222', 'left');
    RAISE EXCEPTION 'player created a baseline for someone else';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  -- Three more clips fill the baseline to five; the sixth is refused.
  INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES
    ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":6}'),
    ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":7}'),
    ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":8}');
  BEGIN
    INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES ('b1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '{"c":9}');
    RAISE EXCEPTION 'a sixth clip was accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- A stranger and a club admin see nothing of anyone else's.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baselines) <> 0 THEN RAISE EXCEPTION 'a club admin can see baselines'; END IF;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips) <> 0 THEN RAISE EXCEPTION 'a club admin can see baseline clips'; END IF;
END $$;

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baselines WHERE user_id <> '22222222-2222-2222-2222-222222222222') <> 0 THEN RAISE EXCEPTION 'a fellow player can see another player''s baseline'; END IF;
END $$;

-- The club coach: reads only the shared, non-junior baseline of a player in their own club.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
DECLARE n int;
BEGIN
  SELECT COUNT(*) INTO n FROM public.action_baselines;
  IF n <> 1 THEN RAISE EXCEPTION 'coach should see exactly one baseline (shared adult in own club), saw %', n; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.action_baselines WHERE user_id = '11111111-1111-1111-1111-111111111111') THEN RAISE EXCEPTION 'coach cannot see the shared adult baseline'; END IF;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips) <> 5 THEN RAISE EXCEPTION 'coach should see the five clips behind that baseline'; END IF;
  -- Not the unshared mate, not the shared junior, not the shared player at another club.
  IF EXISTS (SELECT 1 FROM public.action_baselines WHERE user_id IN ('22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444')) THEN RAISE EXCEPTION 'coach can see a baseline they should not'; END IF;
  -- Read only.
  UPDATE public.action_baselines SET shared_with_coach = false WHERE user_id = '11111111-1111-1111-1111-111111111111';
  IF NOT EXISTS (SELECT 1 FROM public.action_baselines WHERE user_id = '11111111-1111-1111-1111-111111111111' AND shared_with_coach) THEN RAISE EXCEPTION 'coach changed a player''s sharing'; END IF;
  DELETE FROM public.action_baseline_clips;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips) <> 5 THEN RAISE EXCEPTION 'coach deleted clips'; END IF;
  BEGIN
    INSERT INTO public.action_baselines (user_id, hand) VALUES ('11111111-1111-1111-1111-111111111111', 'left');
    RAISE EXCEPTION 'coach created a baseline for a player';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

-- Switching sharing off, or the coach leaving the club, closes the door at once.
RESET ROLE;
UPDATE public.action_baselines SET shared_with_coach = false WHERE user_id = '11111111-1111-1111-1111-111111111111';
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baselines) <> 0 THEN RAISE EXCEPTION 'coach can see a baseline the player stopped sharing'; END IF;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips) <> 0 THEN RAISE EXCEPTION 'coach can see clips of a baseline the player stopped sharing'; END IF;
END $$;

RESET ROLE;
UPDATE public.action_baselines SET shared_with_coach = true WHERE user_id = '11111111-1111-1111-1111-111111111111';
UPDATE public.club_members SET is_active = false WHERE user_id = 'aaaaaaaa-1111-1111-1111-111111111111';
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baselines) <> 0 THEN RAISE EXCEPTION 'an inactive coach can see baselines'; END IF;
END $$;
RESET ROLE;
UPDATE public.club_members SET is_active = true WHERE user_id = 'aaaaaaaa-1111-1111-1111-111111111111';

-- The five-clip guard locks the parent row before it counts, and one saved clip cannot be marked twice.
DO $$
DECLARE def text := lower(pg_get_functiondef('public.action_baseline_clip_limit()'::regprocedure));
BEGIN
  IF position('for update' in def) = 0 OR position('for update' in def) > position('count(*)' in def) THEN
    RAISE EXCEPTION 'the clip limit does not lock the baseline row before it counts';
  END IF;
END $$;

INSERT INTO public.action_baselines (id, user_id, hand)
VALUES ('b1111111-0000-0000-0000-0000000000aa', '11111111-1111-1111-1111-111111111111', 'left');
INSERT INTO public.action_baseline_clips (baseline_id, user_id, pose_frames_id, clip)
VALUES ('b1111111-0000-0000-0000-0000000000aa', '11111111-1111-1111-1111-111111111111', 'c1111111-1111-4111-8111-111111111111', '{"c":"once"}');
DO $$
BEGIN
  INSERT INTO public.action_baseline_clips (baseline_id, user_id, pose_frames_id, clip)
  VALUES ('b1111111-0000-0000-0000-0000000000aa', '11111111-1111-1111-1111-111111111111', 'c1111111-1111-4111-8111-111111111111', '{"c":"twice"}');
  RAISE EXCEPTION 'the same clip was marked twice';
EXCEPTION WHEN unique_violation THEN NULL;
END $$;
-- Clips with no saved pose are not the same clip, so both are kept.
INSERT INTO public.action_baseline_clips (baseline_id, user_id, clip) VALUES
  ('b1111111-0000-0000-0000-0000000000aa', '11111111-1111-1111-1111-111111111111', '{"c":"a"}'),
  ('b1111111-0000-0000-0000-0000000000aa', '11111111-1111-1111-1111-111111111111', '{"c":"b"}');

