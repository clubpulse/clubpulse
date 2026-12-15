-- profiles.role cannot be self-assigned, a second live plan is refused, and the last small-group spot is taken once.
-- Runs after every migration, including 20261215000001, 20261215000002 and 20261215000003.

RESET ROLE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'profiles_protect_role' AND tgrelid = 'public.profiles'::regclass AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'profiles_protect_role trigger is missing';
  END IF;

  IF (SELECT prosecdef FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'protect_profile_role') THEN
    RAISE EXCEPTION 'protect_profile_role must see the caller, not run as its owner';
  END IF;

  IF pg_get_functiondef('public.protect_profile_role()'::regprocedure) NOT LIKE '%current_user IN (''anon'', ''authenticated'')%' THEN
    RAISE EXCEPTION 'protect_profile_role does not check current_user';
  END IF;

  IF has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.profiles', 'role', 'INSERT')
     OR has_column_privilege('anon', 'public.profiles', 'role', 'UPDATE')
     OR has_column_privilege('anon', 'public.profiles', 'role', 'INSERT') THEN
    RAISE EXCEPTION 'browser roles can still write profiles.role';
  END IF;

  IF NOT has_column_privilege('authenticated', 'public.profiles', 'full_name', 'UPDATE')
     OR NOT has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE')
     OR NOT has_column_privilege('authenticated', 'public.profiles', 'push_token', 'UPDATE') THEN
    RAISE EXCEPTION 'signed-in users lost the profile columns the apps write';
  END IF;

  IF has_function_privilege('anon', 'public.grant_plan_if_clear(uuid,text,text,integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.claim_small_group_spot(uuid,uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'browser roles can call the payment claim functions';
  END IF;

  IF NOT has_function_privilege('service_role', 'public.grant_plan_if_clear(uuid,text,text,integer)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.claim_small_group_spot(uuid,uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service role cannot call the payment claim functions';
  END IF;
END $$;

-- Put the production table grants back. The trigger still has to refuse a self-assigned admin role.
GRANT SELECT, INSERT, UPDATE ON public.profiles TO anon, authenticated;

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO public
  USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO public
  WITH CHECK (id = auth.uid());

INSERT INTO auth.users (id, email) VALUES ('abababab-abab-abab-abab-abababababab', 'fresh@club.test');
DELETE FROM public.user_roles WHERE user_id = 'abababab-abab-abab-abab-abababababab';
DELETE FROM public.creds_wallet WHERE user_id = 'abababab-abab-abab-abab-abababababab';
DO $$
BEGIN
  IF to_regclass('public.creds_wallets') IS NOT NULL THEN
    DELETE FROM public.creds_wallets WHERE user_id = 'abababab-abab-abab-abab-abababababab';
  END IF;
END $$;
DELETE FROM public.profiles WHERE id = 'abababab-abab-abab-abab-abababababab';

SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT set_config('request.jwt.claim.role', 'authenticated', false);
SET ROLE authenticated;

UPDATE public.profiles SET full_name = 'Renamed Adult' WHERE id = '11111111-1111-1111-1111-111111111111';

DO $$
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111';
    RAISE EXCEPTION 'a signed-in user set their own role to admin';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF (SELECT role FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111') IS DISTINCT FROM 'user' THEN
    RAISE EXCEPTION 'profiles.role changed';
  END IF;
  IF (SELECT full_name FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111') IS DISTINCT FROM 'Renamed Adult' THEN
    RAISE EXCEPTION 'a signed-in user could not keep their name';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', 'abababab-abab-abab-abab-abababababab', false);

DO $$
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, full_name, email, role)
    VALUES ('abababab-abab-abab-abab-abababababab', 'Fresh', 'fresh@club.test', 'admin');
    RAISE EXCEPTION 'a signed-in user inserted an admin profile';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = 'abababab-abab-abab-abab-abababababab' AND role IS DISTINCT FROM 'user') THEN
    RAISE EXCEPTION 'an inserted profile is not a user';
  END IF;
END $$;

RESET ROLE;
UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111';
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'user' WHERE id = '11111111-1111-1111-1111-111111111111';
    RAISE EXCEPTION 'a signed-in user cleared an admin role';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF (SELECT role FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111') IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'admin role did not stick';
  END IF;
END $$;

RESET ROLE;
UPDATE public.profiles SET role = 'user', full_name = 'Adult One' WHERE id = '11111111-1111-1111-1111-111111111111';

-- Plans: the second live purchase is refused and does not replace the first.
DELETE FROM public.player_subscriptions WHERE user_id = '11111111-1111-1111-1111-111111111111';
DELETE FROM public.plan_subscriptions WHERE user_id = '22222222-2222-2222-2222-222222222222';

DO $$
BEGIN
  IF NOT public.grant_plan_if_clear('11111111-1111-1111-1111-111111111111', 'player', 'pro', 999) THEN
    RAISE EXCEPTION 'first player plan was refused';
  END IF;
  IF public.grant_plan_if_clear('11111111-1111-1111-1111-111111111111', 'player', 'elite', 1499) THEN
    RAISE EXCEPTION 'second player plan was granted';
  END IF;
  IF (SELECT plan FROM public.player_subscriptions WHERE user_id = '11111111-1111-1111-1111-111111111111') IS DISTINCT FROM 'pro' THEN
    RAISE EXCEPTION 'the first player plan was replaced';
  END IF;

  UPDATE public.player_subscriptions SET status = 'canceled' WHERE user_id = '11111111-1111-1111-1111-111111111111';
  IF NOT public.grant_plan_if_clear('11111111-1111-1111-1111-111111111111', 'player', 'elite', 1499) THEN
    RAISE EXCEPTION 'a canceled plan could not be bought again';
  END IF;
  IF (SELECT plan FROM public.player_subscriptions WHERE user_id = '11111111-1111-1111-1111-111111111111') IS DISTINCT FROM 'elite' THEN
    RAISE EXCEPTION 'the new plan was not saved';
  END IF;

  IF NOT public.grant_plan_if_clear('22222222-2222-2222-2222-222222222222', 'coach', 'pro', 2000) THEN
    RAISE EXCEPTION 'first coach plan was refused';
  END IF;
  IF public.grant_plan_if_clear('22222222-2222-2222-2222-222222222222', 'coach', 'elite', 3000) THEN
    RAISE EXCEPTION 'second coach plan was granted';
  END IF;
END $$;

-- Last small-group spot: the second payment is refused and the first booking stays.
INSERT INTO public.square_payments (id, user_id, kind, total_pence, status) VALUES
  ('13131313-1313-1313-1313-131313131313', '11111111-1111-1111-1111-111111111111', 'small_group', 1500, 'paid'),
  ('14141414-1414-1414-1414-141414141414', '22222222-2222-2222-2222-222222222222', 'small_group', 1500, 'paid');

INSERT INTO public.small_group_sessions (id, title, starts_at, price_pence, min_players, max_players, status)
VALUES ('12121212-1212-1212-1212-121212121212', 'Nets', now() + interval '1 day', 1500, 1, 1, 'published');

DO $$
DECLARE
  seated integer;
BEGIN
  IF NOT public.claim_small_group_spot('12121212-1212-1212-1212-121212121212', '11111111-1111-1111-1111-111111111111', '13131313-1313-1313-1313-131313131313') THEN
    RAISE EXCEPTION 'the open spot was refused';
  END IF;
  IF public.claim_small_group_spot('12121212-1212-1212-1212-121212121212', '22222222-2222-2222-2222-222222222222', '14141414-1414-1414-1414-141414141414') THEN
    RAISE EXCEPTION 'the last spot was given twice';
  END IF;
  SELECT count(*) INTO seated FROM public.small_group_bookings
  WHERE session_id = '12121212-1212-1212-1212-121212121212' AND status = 'paid';
  IF seated IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'expected one paid booking, saw %', seated;
  END IF;

  UPDATE public.small_group_sessions SET status = 'cancelled' WHERE id = '12121212-1212-1212-1212-121212121212';
  IF public.claim_small_group_spot('12121212-1212-1212-1212-121212121212', '22222222-2222-2222-2222-222222222222', '14141414-1414-1414-1414-141414141414') THEN
    RAISE EXCEPTION 'a cancelled session accepted a booking';
  END IF;
END $$;

-- The new status is allowed. A made-up one is not.
INSERT INTO public.square_payments (id, user_id, kind, total_pence, status)
VALUES ('15151515-1515-1515-1515-151515151515', '11111111-1111-1111-1111-111111111111', 'plan', 999, 'refund_failed');

DO $$
BEGIN
  BEGIN
    INSERT INTO public.square_payments (id, user_id, kind, total_pence, status)
    VALUES ('16161616-1616-1616-1616-161616161616', '11111111-1111-1111-1111-111111111111', 'plan', 999, 'nope');
    RAISE EXCEPTION 'square_payments accepted a status outside the list';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
