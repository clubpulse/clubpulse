-- Restore the guard that stops a signed-in person setting profiles.role.
--
-- 20261024000001 created public.protect_profile_role() and the profiles_protect_role trigger, and that
-- migration is recorded as applied. The function checked auth.role(), which is null when the JWT claim
-- is unset, and both objects are absent. The policies "Users can update own profile" and
-- "Users can insert own profile" still allow a person to write their own row, and anon and authenticated
-- still have INSERT and UPDATE on profiles.role, so a signed-in user can set role to admin.
--
-- This puts the guard back in the same shape as profiles_guard_dob_confirmation: current_user, not the
-- JWT claim, so a session running as anon or authenticated is blocked even with no JWT. The service role,
-- the SQL editor and the table owner are not blocked. It is not SECURITY DEFINER, so it sees the caller.
-- Idempotent. Apply by hand after a backup. Do not apply it from CI or an agent.
--
-- Column grants are tightened as well. Table-level UPDATE includes every column, so the role column cannot
-- be excluded until that grant is revoked. Signed-in clients only write the name and the push-token fields
-- (src/lib/profile/service.ts and expo/hooks/usePushNotifications.ts). Everything else, including role, is
-- written with the service role.

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' AND NEW.role IS DISTINCT FROM 'user' THEN
      RAISE EXCEPTION 'profiles.role can only be changed by an admin' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'profiles.role can only be changed by an admin' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.protect_profile_role() TO service_role;

DROP TRIGGER IF EXISTS profiles_protect_role ON public.profiles;
CREATE TRIGGER profiles_protect_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

DO $$
DECLARE
  cols text := '';
  col text;
BEGIN
  FOREACH col IN ARRAY ARRAY['full_name', 'display_name', 'push_token', 'push_platform', 'push_updated_at']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = col
    ) THEN
      cols := cols || CASE WHEN cols = '' THEN '' ELSE ', ' END || quote_ident(col);
    END IF;
  END LOOP;

  EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated';
  IF cols <> '' THEN
    EXECUTE 'GRANT UPDATE (' || cols || ') ON TABLE public.profiles TO authenticated';
  END IF;
END $$;
