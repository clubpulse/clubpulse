-- Close the linked-coach read hole.
--
-- 20261216000001 made public.is_linked_coach the read gate for analysis_results, academy_lesson_progress,
-- and the session-videos and net-lab-clips buckets. A link was any academy squad row, or any coaching_bookings
-- row with status confirmed or completed. It did not ask whether the reader was a coach, and it did not ask
-- for a DBS check when the player is under 18.
--
-- On production the authenticated role can UPDATE and INSERT every column of coaching_bookings. The policy
-- "coaching_bookings: parties update" (20261024000018) has USING and no WITH CHECK, so a party to a booking
-- can point player_user_id, coach_user_id and status at someone else and become their linked coach.
-- academy_squads and academy_squad_members also grant INSERT, UPDATE and DELETE to authenticated, but the
-- only policies are SELECT, so row security already refuses a client write. Those grants are revoked here
-- so a later policy cannot open a squad-shaped link.
--
-- Production also has "Users can insert own roles" on user_roles (WITH CHECK auth.uid() = user_id only).
-- A signed-in user can insert role coach for themselves. The app never does that from the browser: sign-up,
-- onboarding and POST /api/profile/roles all write with the service role, and the only self-serve client
-- role that route accepts is player. Client writes to user_roles are revoked so a forged coach role cannot
-- satisfy is_linked_coach.
--
-- Columns the signed-in app actually updates on coaching_bookings, both through the user client in
-- src/lib/actions/coaching.ts (server actions, not the service role):
--   rateSession          player_rating, player_feedback   (the player, and only once status is completed)
--   updateBookingStatus  status, confirmed_at             (the coach, to confirmed or cancelled)
-- bookSession and completeSession call book_coaching_session and complete_coaching_session. Those are
-- SECURITY DEFINER and run as the function owner, so this column grant does not apply to them. Other
-- server writes use the service role, which keeps its table grant and is not blocked by the client trigger.
--
-- Apply after 20261216000001. Do not apply from CI. Roll back with
-- supabase/rollbacks/20261217000001_linked_coach_no_forge.down.sql before the contest rollback, if both
-- were applied: the contest migration calls profile_is_under_18 from this file.
--
-- Safe to run more than once.

-- 1. Who counts as under 18. A club junior mark wins over a date of birth, same as the rest of the app.
-- A date of birth wins over age_years. When neither is known, someone every active club has marked adult
-- is an adult; everyone else is treated as under 18, so a coach needs a cleared DBS before the read.
-- That is the same fallback as the clip replay (unknown age is not treated as an adult).
CREATE OR REPLACE FUNCTION public.profile_is_under_18(p_user uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  dob date;
  stored int;
  years int;
  members int;
  club_junior boolean;
  club_adult boolean;
  found boolean;
BEGIN
  IF p_user IS NULL THEN
    RETURN true;
  END IF;

  SELECT p.date_of_birth, p.age_years, true
    INTO dob, stored, found
  FROM public.profiles p
  WHERE p.id = p_user;

  IF NOT COALESCE(found, false) THEN
    RETURN true;
  END IF;

  SELECT count(*)::int,
         bool_or(m.is_junior IS TRUE),
         bool_and(m.is_junior IS FALSE)
    INTO members, club_junior, club_adult
  FROM public.club_members m
  WHERE m.user_id = p_user AND m.is_active IS TRUE;

  IF COALESCE(club_junior, false) THEN
    RETURN true;
  END IF;

  IF dob IS NOT NULL THEN
    years := EXTRACT(YEAR FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'))::int - EXTRACT(YEAR FROM dob)::int;
    IF EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(MONTH FROM dob)
       OR (EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) = EXTRACT(MONTH FROM dob)
           AND EXTRACT(DAY FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(DAY FROM dob)) THEN
      years := years - 1;
    END IF;
    RETURN years < 18;
  END IF;

  IF stored IS NOT NULL THEN
    RETURN stored < 18;
  END IF;

  RETURN NOT (members > 0 AND COALESCE(club_adult, false));
END;
$$;

-- A real coach: an active club coach or club admin, or a coach role the server stored on user_roles.
-- A client can no longer insert that role (see the trigger below).
CREATE OR REPLACE FUNCTION public.is_real_coach(p_coach uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_coach IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM public.club_members m
      WHERE m.user_id = p_coach
        AND m.is_active IS TRUE
        AND m.role::text IN ('coach', 'club_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = p_coach AND r.role::text = 'coach'
    )
  );
$$;

-- coachAccess() in src/lib/launch/rules.ts: any DBS row with status valid, and no expiry or an expiry
-- on or after today in UK time. It does not require an enhanced check.
CREATE OR REPLACE FUNCTION public.coach_dbs_cleared(p_coach uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.dbs_checks d
    WHERE d.user_id = p_coach
      AND d.status = 'valid'
      AND (
        d.expiry_date IS NULL
        OR d.expiry_date >= (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/London')::date
      )
  );
$$;

REVOKE ALL ON FUNCTION public.profile_is_under_18(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_real_coach(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.coach_dbs_cleared(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.profile_is_under_18(uuid), public.is_real_coach(uuid), public.coach_dbs_cleared(uuid) TO service_role;

CREATE INDEX IF NOT EXISTS dbs_checks_user_status_idx ON public.dbs_checks (user_id, status);

-- 2. The read gate. Same two links as before (squad, or a confirmed or completed booking), and now
-- the reader must be a real coach. Under 18 additionally needs a cleared, unexpired DBS check.
CREATE OR REPLACE FUNCTION public.is_linked_coach(p_coach uuid, p_player uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_coach IS NOT NULL AND p_player IS NOT NULL AND p_coach <> p_player
    AND public.is_real_coach(p_coach)
    AND (
      NOT public.profile_is_under_18(p_player)
      OR public.coach_dbs_cleared(p_coach)
    )
    AND (
      EXISTS (
        SELECT 1 FROM public.academy_squad_members m
        JOIN public.academy_squads s ON s.id = m.squad_id
        WHERE s.coach_id = p_coach AND m.player_id = p_player
      )
      OR EXISTS (
        SELECT 1 FROM public.coaching_bookings b
        WHERE b.coach_user_id = p_coach
          AND b.player_user_id = p_player
          AND b.status IN ('confirmed', 'completed')
      )
    );
$$;

REVOKE ALL ON FUNCTION public.is_linked_coach(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_linked_coach(uuid, uuid) TO authenticated, service_role;

-- 3. Client writes cannot move a booking onto another person, or confirm it from the player side.
-- SECURITY INVOKER so current_user is the session role. The booking RPCs and the service role are not
-- anon or authenticated, so they still insert and complete bookings.
CREATE OR REPLACE FUNCTION public.guard_coaching_booking_client()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'coaching bookings are created by the booking function' USING ERRCODE = '42501';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.player_user_id IS DISTINCT FROM OLD.player_user_id
     OR NEW.coach_user_id IS DISTINCT FROM OLD.coach_user_id
     OR NEW.club_id IS DISTINCT FROM OLD.club_id
     OR NEW.session_date IS DISTINCT FROM OLD.session_date
     OR NEW.session_time IS DISTINCT FROM OLD.session_time
     OR NEW.scores_paid IS DISTINCT FROM OLD.scores_paid
     OR NEW.coach_notes IS DISTINCT FROM OLD.coach_notes
     OR NEW.booked_at IS DISTINCT FROM OLD.booked_at
     OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
  THEN
    RAISE EXCEPTION 'coaching booking identity cannot be changed' USING ERRCODE = '42501';
  END IF;

  IF auth.uid() = OLD.player_user_id AND auth.uid() IS DISTINCT FROM OLD.coach_user_id THEN
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at THEN
      RAISE EXCEPTION 'a player can only rate a completed session' USING ERRCODE = '42501';
    END IF;
    IF OLD.status IS DISTINCT FROM 'completed' THEN
      RAISE EXCEPTION 'a player can only rate a completed session' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.coach_user_id THEN
    IF NEW.player_rating IS DISTINCT FROM OLD.player_rating
       OR NEW.player_feedback IS DISTINCT FROM OLD.player_feedback THEN
      RAISE EXCEPTION 'a coach cannot write the player rating' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('confirmed', 'cancelled') THEN
      RAISE EXCEPTION 'a coach can confirm or cancel a booking' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'not a party to this booking' USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.guard_coaching_booking_client() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_coaching_booking_client() TO authenticated, service_role;

DROP TRIGGER IF EXISTS coaching_bookings_guard_client ON public.coaching_bookings;
CREATE TRIGGER coaching_bookings_guard_client
  BEFORE INSERT OR UPDATE ON public.coaching_bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_coaching_booking_client();

-- Table UPDATE would include every column. Revoke it, then grant only the four the app sets.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.coaching_bookings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.coaching_bookings TO authenticated;
GRANT UPDATE (player_rating, player_feedback, status, confirmed_at) ON public.coaching_bookings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coaching_bookings TO service_role;

DROP POLICY IF EXISTS "coaching_bookings: parties update" ON public.coaching_bookings;
DROP POLICY IF EXISTS "coaching_bookings: player create" ON public.coaching_bookings;
DROP POLICY IF EXISTS "coaching_bookings: coach sets status" ON public.coaching_bookings;
DROP POLICY IF EXISTS "coaching_bookings: player rates" ON public.coaching_bookings;

CREATE POLICY "coaching_bookings: coach sets status" ON public.coaching_bookings
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = coach_user_id)
  WITH CHECK (
    (SELECT auth.uid()) = coach_user_id
    AND status IN ('pending', 'confirmed', 'cancelled')
  );

CREATE POLICY "coaching_bookings: player rates" ON public.coaching_bookings
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = player_user_id AND status = 'completed')
  WITH CHECK ((SELECT auth.uid()) = player_user_id AND status = 'completed');

-- 4. Squad rows are server-written (src/lib/academy/refine.ts uses the service role). Clients keep the read.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.academy_squads, public.academy_squad_members FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.academy_squads, public.academy_squad_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_squads, public.academy_squad_members TO service_role;

-- 5. A signed-in user cannot grant themselves coach. The server (service role, and the sign-up definer) still can.
CREATE OR REPLACE FUNCTION public.guard_user_role_client()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'roles are assigned by the server' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_user_role_client() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_user_role_client() TO authenticated, service_role;

DROP TRIGGER IF EXISTS user_roles_guard_client ON public.user_roles;
CREATE TRIGGER user_roles_guard_client
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_role_client();

DROP POLICY IF EXISTS "Users can insert own roles" ON public.user_roles;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_roles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO service_role;
