-- Contest writes are refused for a signed-in user. The server can record an adult session, cannot name a
-- junior or a missing profile, cannot reopen a finished session, and cannot clear the points claim.
-- 1111 and 2222 are adults. 3333 and 7777 are under 18. 8888 is a club-marked junior with an adult date of birth.

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.netlab_sessions', 'INSERT')
     OR has_table_privilege('authenticated', 'public.netlab_sessions', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.netlab_sessions', 'DELETE')
     OR has_table_privilege('authenticated', 'public.netlab_balls', 'INSERT')
     OR has_table_privilege('authenticated', 'public.netlab_fields', 'UPDATE')
     OR has_table_privilege('anon', 'public.netlab_sessions', 'SELECT') THEN
    RAISE EXCEPTION 'browser roles can still write contest rows, or anon can read them';
  END IF;
  IF NOT has_table_privilege('authenticated', 'public.netlab_sessions', 'SELECT')
     OR NOT has_table_privilege('service_role', 'public.netlab_sessions', 'INSERT')
     OR NOT has_table_privilege('service_role', 'public.netlab_balls', 'UPDATE')
     OR NOT has_table_privilege('service_role', 'public.netlab_sessions', 'DELETE') THEN
    RAISE EXCEPTION 'players lost the read, or the service role lost the contest write';
  END IF;
  IF NOT has_column_privilege('authenticated', 'public.netlab_profiles', 'batting_hand', 'UPDATE') THEN
    RAISE EXCEPTION 'a player can no longer set their batting hand';
  END IF;
  IF public.netlab_pair_ok(
       '11111111-1111-1111-1111-111111111111',
       '11111111-1111-1111-1111-111111111111',
       '33333333-3333-3333-3333-333333333333'
     ) THEN
    RAISE EXCEPTION 'an adult may play a junior';
  END IF;
  IF public.netlab_pair_ok(
       '11111111-1111-1111-1111-111111111111',
       '11111111-1111-1111-1111-111111111111',
       '88888888-8888-8888-8888-888888888888'
     ) THEN
    RAISE EXCEPTION 'an adult may play a club-marked junior';
  END IF;
  IF NOT public.netlab_pair_ok(
       '33333333-3333-3333-3333-333333333333',
       '33333333-3333-3333-3333-333333333333',
       '77777777-7777-7777-7777-777777777777'
     ) THEN
    RAISE EXCEPTION 'two under-18s were refused as a pair';
  END IF;
  IF NOT public.netlab_pair_ok(
       '11111111-1111-1111-1111-111111111111',
       '11111111-1111-1111-1111-111111111111',
       '22222222-2222-2222-2222-222222222222'
     ) THEN
    RAISE EXCEPTION 'two adults were refused as a pair';
  END IF;
END $$;

INSERT INTO auth.users (id, email) VALUES ('abcdabcd-abcd-abcd-abcd-abcdabcdabcd', 'noprofile@club.test');
DELETE FROM public.profiles WHERE id = 'abcdabcd-abcd-abcd-abcd-abcdabcdabcd';

DO $$
DECLARE sid uuid := 'd0d0d0d0-0000-0000-0000-0000000000d1';
BEGIN
  BEGIN
    INSERT INTO public.netlab_sessions (id, bowler_id, batter_id, created_by, total_balls, status)
    VALUES (
      sid,
      '11111111-1111-1111-1111-111111111111',
      '33333333-3333-3333-3333-333333333333',
      '11111111-1111-1111-1111-111111111111',
      6, 'live'
    );
    RAISE EXCEPTION 'the server stored a session against a junior';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.netlab_sessions (id, bowler_id, batter_id, created_by, total_balls, status)
    VALUES (
      sid,
      '11111111-1111-1111-1111-111111111111',
      'abcdabcd-abcd-abcd-abcd-abcdabcdabcd',
      '11111111-1111-1111-1111-111111111111',
      6, 'live'
    );
    RAISE EXCEPTION 'the server stored a session against a user with no profile';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.netlab_sessions (id, bowler_id, batter_id, created_by, total_balls, status)
    VALUES (
      sid,
      '33333333-3333-3333-3333-333333333333',
      '77777777-7777-7777-7777-777777777777',
      '33333333-3333-3333-3333-333333333333',
      6, 'live'
    );
    RAISE EXCEPTION 'a junior without consent stored a session';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO public.netlab_sessions (id, bowler_id, batter_id, created_by, total_balls, status)
  VALUES (
    sid,
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    6, 'live'
  );
  INSERT INTO public.netlab_fields (session_id, created_by, fielders, boundary_m)
  VALUES (
    sid,
    '11111111-1111-1111-1111-111111111111',
    '[{"id":"1"},{"id":"2"},{"id":"3"},{"id":"4"},{"id":"5"},{"id":"6"},{"id":"7"},{"id":"8"},{"id":"9"},{"id":"10"},{"id":"11"}]'::jsonb,
    65
  );
  INSERT INTO public.netlab_balls (session_id, created_by, ball_index, outcome, confidence)
  VALUES (sid, '11111111-1111-1111-1111-111111111111', 0, 'dot', 1);

  UPDATE public.netlab_sessions
  SET status = 'done', points_awarded = true, result = '{"winner":"bowler"}'::jsonb, ended_at = now()
  WHERE id = sid;

  BEGIN
    UPDATE public.netlab_sessions SET status = 'live' WHERE id = sid;
    RAISE EXCEPTION 'a finished session was reopened';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.netlab_sessions SET points_awarded = false WHERE id = sid;
    RAISE EXCEPTION 'the points claim was cleared';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.netlab_balls (session_id, created_by, ball_index, outcome, confidence)
    VALUES (sid, '11111111-1111-1111-1111-111111111111', 1, '6', 1);
    RAISE EXCEPTION 'a ball was added to a finished session';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  IF (SELECT status FROM public.netlab_sessions WHERE id = sid) IS DISTINCT FROM 'done' THEN
    RAISE EXCEPTION 'session status did not stay done';
  END IF;
  IF NOT (SELECT points_awarded FROM public.netlab_sessions WHERE id = sid) THEN
    RAISE EXCEPTION 'points_awarded was cleared';
  END IF;
  IF (SELECT COUNT(*) FROM public.netlab_balls WHERE session_id = sid) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'a finished session gained a ball';
  END IF;
END $$;

-- A signed-in user still cannot write, even if the table grant is put back. The trigger refuses them.
GRANT INSERT, UPDATE, DELETE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls TO authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    INSERT INTO public.netlab_sessions (bowler_id, batter_id, created_by, total_balls, status)
    VALUES (
      '11111111-1111-1111-1111-111111111111',
      '22222222-2222-2222-2222-222222222222',
      '11111111-1111-1111-1111-111111111111',
      6, 'live'
    );
    RAISE EXCEPTION 'a signed-in user inserted a contest session';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  -- No write policy: an update that is not allowed changes nothing and does not raise. FOUND is the refusal.
  UPDATE public.netlab_sessions SET status = 'live' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000d1';
  IF FOUND THEN RAISE EXCEPTION 'a signed-in user reopened a contest session'; END IF;
  BEGIN
    INSERT INTO public.netlab_balls (session_id, created_by, ball_index, outcome, confidence)
    VALUES ('d0d0d0d0-0000-0000-0000-0000000000d1', '11111111-1111-1111-1111-111111111111', 2, '4', 1);
    RAISE EXCEPTION 'a signed-in user inserted a ball';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
REVOKE INSERT, UPDATE, DELETE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls FROM authenticated;

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.netlab_sessions WHERE created_by = '11111111-1111-1111-1111-111111111111' AND status = 'live') <> 0 THEN
    RAISE EXCEPTION 'a client session was stored';
  END IF;
  IF (SELECT COUNT(*) FROM public.netlab_balls WHERE session_id = 'd0d0d0d0-0000-0000-0000-0000000000d1') IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'a client ball was stored';
  END IF;
END $$;
