-- Rolls back 20261217000002_netlab_contest_server_only.sql.
-- Run by hand after a backup, before rolling back 20261217000001.
-- Then remove 20261217000002 from supabase_migrations.schema_migrations if it was recorded.
-- Sessions keep their rows. The points_awarded flag is dropped.

-- Write policies and grants as 20261215000004 left them.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls TO authenticated, service_role;

DROP POLICY IF EXISTS netlab_sessions_insert ON public.netlab_sessions;
CREATE POLICY netlab_sessions_insert ON public.netlab_sessions FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND (bowler_id = (SELECT auth.uid()) OR batter_id = (SELECT auth.uid())) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_sessions_update ON public.netlab_sessions;
CREATE POLICY netlab_sessions_update ON public.netlab_sessions FOR UPDATE TO authenticated
  USING (created_by = (SELECT auth.uid()))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_sessions_delete ON public.netlab_sessions;
CREATE POLICY netlab_sessions_delete ON public.netlab_sessions FOR DELETE TO authenticated
  USING (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS netlab_fields_insert ON public.netlab_fields;
CREATE POLICY netlab_fields_insert ON public.netlab_fields FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_fields_update ON public.netlab_fields;
CREATE POLICY netlab_fields_update ON public.netlab_fields FOR UPDATE TO authenticated
  USING (public.netlab_is_creator(session_id))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_fields_delete ON public.netlab_fields;
CREATE POLICY netlab_fields_delete ON public.netlab_fields FOR DELETE TO authenticated
  USING (public.netlab_is_creator(session_id));

DROP POLICY IF EXISTS netlab_balls_insert ON public.netlab_balls;
CREATE POLICY netlab_balls_insert ON public.netlab_balls FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_balls_update ON public.netlab_balls;
CREATE POLICY netlab_balls_update ON public.netlab_balls FOR UPDATE TO authenticated
  USING (public.netlab_is_creator(session_id))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_balls_delete ON public.netlab_balls;
CREATE POLICY netlab_balls_delete ON public.netlab_balls FOR DELETE TO authenticated
  USING (public.netlab_is_creator(session_id));

CREATE OR REPLACE FUNCTION public.netlab_guard_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.created_by IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'netlab_owner' USING ERRCODE = '42501';
  END IF;
  IF NOT public.net_lab_may_store(NEW.created_by) THEN
    RAISE EXCEPTION 'netlab_consent' USING ERRCODE = '42501';
  END IF;
  IF TG_TABLE_NAME = 'netlab_sessions' THEN
    IF NEW.created_by <> NEW.bowler_id AND NEW.created_by <> NEW.batter_id THEN
      RAISE EXCEPTION 'netlab_participant' USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT public.netlab_is_creator(NEW.session_id) THEN
      RAISE EXCEPTION 'netlab_session' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.netlab_guard_write() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_guard_write() TO authenticated, service_role;

ALTER TABLE public.netlab_sessions DROP COLUMN IF EXISTS points_awarded;

-- net_lab_may_store back to the body from 20261211000002, which does not call net_lab_store_allowed.
CREATE OR REPLACE FUNCTION public.net_lab_may_store(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  dob date;
  years int;
  members int;
  club_junior boolean;
  club_adult boolean;
  latest text;
  guardian_ok boolean;
  verified_parent boolean;
BEGIN
  IF uid IS NULL OR uid IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;

  SELECT p.date_of_birth INTO dob FROM public.profiles p WHERE p.id = uid;

  SELECT
    count(*)::int,
    bool_or(m.is_junior IS TRUE),
    bool_and(m.is_junior IS FALSE)
  INTO members, club_junior, club_adult
  FROM public.club_members m
  WHERE m.user_id = uid AND m.is_active IS TRUE;

  club_junior := coalesce(club_junior, false);
  club_adult := members > 0 AND coalesce(club_adult, false);

  IF dob IS NULL THEN
    RETURN club_adult;
  END IF;

  years := EXTRACT(YEAR FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'))::int - EXTRACT(YEAR FROM dob)::int;
  IF EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(MONTH FROM dob)
     OR (EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) = EXTRACT(MONTH FROM dob)
         AND EXTRACT(DAY FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(DAY FROM dob)) THEN
    years := years - 1;
  END IF;

  IF NOT club_junior AND years >= 18 THEN
    RETURN true;
  END IF;

  SELECT c.action::text INTO latest
  FROM public.consent_records c
  JOIN public.child_profiles cp ON cp.id = c.child_id
  WHERE cp.linked_user_id = uid
    AND c.consent_type = 'general_participation'
  ORDER BY c.created_at DESC
  LIMIT 1;

  IF latest = 'withdrawn' THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.guardian_consents g
    WHERE g.user_id = uid AND g.confirmed_at IS NOT NULL
  ) INTO guardian_ok;

  SELECT EXISTS (
    SELECT 1
    FROM public.child_profiles cp
    JOIN public.parent_child_links l ON l.child_id = cp.id
    WHERE cp.linked_user_id = uid AND l.verified_at IS NOT NULL
  ) INTO verified_parent;

  RETURN coalesce(guardian_ok, false) OR coalesce(verified_parent, false);
END;
$$;
REVOKE ALL ON FUNCTION public.net_lab_may_store(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.net_lab_may_store(uuid) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.netlab_pair_ok(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS public.net_lab_store_allowed(uuid);
