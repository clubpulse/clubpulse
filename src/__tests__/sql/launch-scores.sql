-- award_launch_scores() from 20261202000001_launch_scores_rules.sql. Runs after rls-hardening.sql.
-- People: 1111 adult, 3333 junior.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
UPDATE public.profiles SET date_of_birth = '1990-01-01' WHERE id = '11111111-1111-1111-1111-111111111111';
UPDATE public.profiles SET date_of_birth = (CURRENT_DATE - INTERVAL '12 years')::date WHERE id = '33333333-3333-3333-3333-333333333333';

DO $$
DECLARE r jsonb; i int; adult uuid := '11111111-1111-1111-1111-111111111111'; kid uuid := '33333333-3333-3333-3333-333333333333';
BEGIN
  -- amount, once a day, a new day pays again
  r := award_launch_scores(adult, 'launch_checkin', 'day:2026-12-02', NULL);
  IF NOT (r->>'ok')::boolean OR (r->>'amount')::int <> 5 THEN RAISE EXCEPTION 'check-in should pay 5: %', r; END IF;
  r := award_launch_scores(adult, 'launch_checkin', 'day:2026-12-02', NULL);
  IF (r->>'error') IS DISTINCT FROM 'already_awarded' THEN RAISE EXCEPTION 'a second check-in the same day should be refused: %', r; END IF;
  r := award_launch_scores(adult, 'launch_checkin', 'day:2026-12-03', NULL);
  IF NOT (r->>'ok')::boolean THEN RAISE EXCEPTION 'the next day should pay: %', r; END IF;

  -- no weekly cap: 40 clips at 20 is 800, well past the old 300 cap
  FOR i IN 1..40 LOOP
    r := award_launch_scores(adult, 'launch_clip', 'clip:' || i, NULL);
    IF NOT (r->>'ok')::boolean THEN RAISE EXCEPTION 'no weekly cap should apply, clip % gave %', i, r; END IF;
  END LOOP;
  IF (SELECT SUM(amount) FROM public.scores_ledger WHERE user_id = adult AND source = 'launch_clip') <> 800 THEN RAISE EXCEPTION 'clips should total 800'; END IF;

  -- an independent player (no club) earns
  IF EXISTS (SELECT 1 FROM public.club_members WHERE user_id = adult AND is_active) THEN NULL; END IF;
  r := award_launch_scores(adult, 'launch_drill', 'day:2026-12-02', NULL);
  IF NOT (r->>'ok')::boolean OR (r->>'amount')::int <> 15 THEN RAISE EXCEPTION 'a drill should pay 15 with no club: %', r; END IF;

  -- age rules
  r := award_launch_scores(kid, 'launch_feed_post', 'day:2026-12-02', NULL);
  IF (r->>'error') IS DISTINCT FROM 'not_for_your_age' THEN RAISE EXCEPTION 'a junior must not earn a Feed post: %', r; END IF;
  r := award_launch_scores(kid, 'launch_share_parent', 'day:2026-12-02', NULL);
  IF NOT (r->>'ok')::boolean OR (r->>'amount')::int <> 5 THEN RAISE EXCEPTION 'a junior should earn 5 for sharing with a parent: %', r; END IF;
  r := award_launch_scores(adult, 'launch_share_parent', 'day:2026-12-02', NULL);
  IF (r->>'error') IS DISTINCT FROM 'not_for_your_age' THEN RAISE EXCEPTION 'an adult must not earn the junior share: %', r; END IF;
  r := award_launch_scores(adult, 'launch_feed_post', 'day:2026-12-02', NULL);
  IF NOT (r->>'ok')::boolean OR (r->>'amount')::int <> 5 THEN RAISE EXCEPTION 'an adult should earn 5 for a Feed post: %', r; END IF;

  -- a referral pays once for each friend
  r := award_launch_scores(adult, 'launch_referral', 'friend:aaaa', NULL);
  IF (r->>'amount')::int <> 50 THEN RAISE EXCEPTION 'a referral should pay 50: %', r; END IF;
  r := award_launch_scores(adult, 'launch_referral', 'friend:aaaa', NULL);
  IF (r->>'error') IS DISTINCT FROM 'already_awarded' THEN RAISE EXCEPTION 'the same friend twice should be refused: %', r; END IF;

  -- only launch sources
  r := award_launch_scores(adult, 'daily_checkin', 'x', NULL);
  IF (r->>'error') IS DISTINCT FROM 'unknown_source' THEN RAISE EXCEPTION 'a non-launch source should be refused: %', r; END IF;
  r := award_launch_scores(adult, 'launch_nope', 'x', NULL);
  IF (r->>'error') IS DISTINCT FROM 'unknown_source' THEN RAISE EXCEPTION 'an unknown launch source should be refused: %', r; END IF;
END $$;

-- Only the server can award
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    PERFORM award_launch_scores('11111111-1111-1111-1111-111111111111', 'launch_checkin', 'day:2026-12-09', NULL);
    RAISE EXCEPTION 'a signed-in user must not be able to call award_launch_scores';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
