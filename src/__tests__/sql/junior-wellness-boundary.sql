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

-- KNOWN DATA-LAYER CONCERN (documented in JUNIOR_ACCESS_SECURITY_QA.md): the table policy is own-only for every age, so a
-- junior's own signed-in database session can still read their own historical rows. The application no longer serves them.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
