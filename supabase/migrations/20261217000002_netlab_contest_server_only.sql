-- Contest writes are server-only, a finished session cannot be reopened, and points are claimed once.
--
-- 20261215000004 granted authenticated INSERT, UPDATE and DELETE on netlab_sessions, netlab_fields and
-- netlab_balls. netlab_guard_write only checked created_by and net_lab_may_store, and it returned early
-- when auth.uid() was null. A signed-in user could insert balls with any outcome, set a finished session
-- back to live, and name any auth user as the opponent. finishContestSession awards points when it wins
-- the status update, so reopening a session and finishing again paid out twice.
--
-- The Next.js flag NEXT_PUBLIC_NETLAB_CONTEST_ENABLED is not set on the production project, so the page
-- and the API routes 404. These tables are still in the Data API, so the grants are live without the flag.
-- The app's contest routes write with the service role after this change (src/lib/net-lab/contest/server.ts).
-- Profile totals stay server-written, and a player can still update their own batting_hand.
--
-- Apply after 20261217000001 (this file calls profile_is_under_18). Do not apply from CI.
-- Roll back with supabase/rollbacks/20261217000002_netlab_contest_server_only.down.sql
-- before rolling back 20261217000001.
--
-- Safe to run more than once.

-- 1. The under-18 store check, without the "only the signed-in user" guard, so the service role can
-- apply it to the session creator. net_lab_may_store keeps that guard for direct client calls.
CREATE OR REPLACE FUNCTION public.net_lab_store_allowed(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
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
  IF uid IS NULL THEN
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

CREATE OR REPLACE FUNCTION public.net_lab_may_store(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF uid IS NULL OR uid IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;
  RETURN public.net_lab_store_allowed(uid);
END;
$$;

REVOKE ALL ON FUNCTION public.net_lab_store_allowed(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.net_lab_may_store(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.net_lab_store_allowed(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.net_lab_may_store(uuid) TO authenticated, service_role;

-- 2. Both players must be real profiles, the caller must be one of them, and they must be in the
-- same age group. An adult cannot name a junior, and a junior cannot name an adult. Two adults can
-- play, and two under-18s can play. profile_is_under_18 comes from 20261217000001.
CREATE OR REPLACE FUNCTION public.netlab_pair_ok(p_created uuid, p_bowler uuid, p_batter uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_created IS NOT NULL
    AND p_bowler IS NOT NULL
    AND p_batter IS NOT NULL
    AND p_bowler <> p_batter
    AND (p_created = p_bowler OR p_created = p_batter)
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = p_bowler)
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = p_batter)
    AND public.profile_is_under_18(p_bowler) = public.profile_is_under_18(p_batter);
$$;

REVOKE ALL ON FUNCTION public.netlab_pair_ok(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.netlab_pair_ok(uuid, uuid, uuid) TO service_role;

-- 3. One claim per session. Existing finished sessions are already claimed so they cannot pay out again.
ALTER TABLE public.netlab_sessions ADD COLUMN IF NOT EXISTS points_awarded boolean NOT NULL DEFAULT false;
UPDATE public.netlab_sessions SET points_awarded = true WHERE status = 'done' AND NOT points_awarded;

-- SECURITY INVOKER so current_user is the session role. Browser roles are refused even if a grant is
-- put back. The service role and the table owner still write, and the invariants below apply to them too.
CREATE OR REPLACE FUNCTION public.netlab_guard_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  sess public.netlab_sessions%ROWTYPE;
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'netlab_server_only' USING ERRCODE = '42501';
  END IF;

  IF TG_TABLE_NAME = 'netlab_sessions' THEN
    IF TG_OP = 'INSERT' THEN
      IF NOT public.netlab_pair_ok(NEW.created_by, NEW.bowler_id, NEW.batter_id) THEN
        RAISE EXCEPTION 'netlab_opponent' USING ERRCODE = '42501';
      END IF;
      IF NOT public.net_lab_store_allowed(NEW.created_by) THEN
        RAISE EXCEPTION 'netlab_consent' USING ERRCODE = '42501';
      END IF;
    ELSE
      IF OLD.status = 'done' AND NEW.status IS DISTINCT FROM 'done' THEN
        RAISE EXCEPTION 'netlab_reopen' USING ERRCODE = '42501';
      END IF;
      IF OLD.points_awarded AND NOT COALESCE(NEW.points_awarded, false) THEN
        RAISE EXCEPTION 'netlab_points' USING ERRCODE = '42501';
      END IF;
      IF COALESCE(NEW.points_awarded, false) AND NEW.status IS DISTINCT FROM 'done' THEN
        RAISE EXCEPTION 'netlab_points' USING ERRCODE = '42501';
      END IF;
      IF NEW.bowler_id IS DISTINCT FROM OLD.bowler_id
         OR NEW.batter_id IS DISTINCT FROM OLD.batter_id
         OR NEW.created_by IS DISTINCT FROM OLD.created_by
         OR NEW.total_balls IS DISTINCT FROM OLD.total_balls THEN
        RAISE EXCEPTION 'netlab_identity' USING ERRCODE = '42501';
      END IF;
      IF OLD.status = 'done' AND (
           NEW.result IS DISTINCT FROM OLD.result
        OR NEW.ended_at IS DISTINCT FROM OLD.ended_at
        OR NEW.format IS DISTINCT FROM OLD.format
        OR NEW.started_at IS DISTINCT FROM OLD.started_at
        OR NEW.points_awarded IS DISTINCT FROM OLD.points_awarded
      ) THEN
        RAISE EXCEPTION 'netlab_frozen' USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  SELECT * INTO sess FROM public.netlab_sessions WHERE id = NEW.session_id;
  IF NOT FOUND OR sess.status = 'done' OR sess.created_by IS DISTINCT FROM NEW.created_by THEN
    RAISE EXCEPTION 'netlab_session' USING ERRCODE = '42501';
  END IF;
  IF NOT public.net_lab_store_allowed(NEW.created_by) THEN
    RAISE EXCEPTION 'netlab_consent' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.netlab_guard_write() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_guard_write() TO authenticated, service_role;

-- 4. No client writes. Reads stay with the two players. The service role keeps the writes the API uses,
-- including deleting a session whose field insert failed.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.netlab_sessions, public.netlab_fields, public.netlab_balls TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls TO service_role;

DROP POLICY IF EXISTS netlab_sessions_insert ON public.netlab_sessions;
DROP POLICY IF EXISTS netlab_sessions_update ON public.netlab_sessions;
DROP POLICY IF EXISTS netlab_sessions_delete ON public.netlab_sessions;
DROP POLICY IF EXISTS netlab_fields_insert ON public.netlab_fields;
DROP POLICY IF EXISTS netlab_fields_update ON public.netlab_fields;
DROP POLICY IF EXISTS netlab_fields_delete ON public.netlab_fields;
DROP POLICY IF EXISTS netlab_balls_insert ON public.netlab_balls;
DROP POLICY IF EXISTS netlab_balls_update ON public.netlab_balls;
DROP POLICY IF EXISTS netlab_balls_delete ON public.netlab_balls;
