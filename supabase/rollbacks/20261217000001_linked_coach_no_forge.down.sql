-- Rolls back 20261217000001_linked_coach_no_forge.sql.
-- Run by hand after a backup. If 20261217000002 was applied, roll that back first: it calls
-- profile_is_under_18, which this file drops.
-- Then remove 20261217000001 from supabase_migrations.schema_migrations if it was recorded.

DROP TRIGGER IF EXISTS user_roles_guard_client ON public.user_roles;
DROP FUNCTION IF EXISTS public.guard_user_role_client();

DROP POLICY IF EXISTS "Users can insert own roles" ON public.user_roles;
CREATE POLICY "Users can insert own roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON public.user_roles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON public.academy_squads, public.academy_squad_members TO authenticated;

DROP TRIGGER IF EXISTS coaching_bookings_guard_client ON public.coaching_bookings;
DROP FUNCTION IF EXISTS public.guard_coaching_booking_client();

DROP POLICY IF EXISTS "coaching_bookings: coach sets status" ON public.coaching_bookings;
DROP POLICY IF EXISTS "coaching_bookings: player rates" ON public.coaching_bookings;
CREATE POLICY "coaching_bookings: parties update" ON public.coaching_bookings
  FOR UPDATE TO authenticated
  USING (auth.uid() IN (player_user_id, coach_user_id));
CREATE POLICY "coaching_bookings: player create" ON public.coaching_bookings
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = player_user_id);
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON public.coaching_bookings TO authenticated;

CREATE OR REPLACE FUNCTION public.is_linked_coach(p_coach uuid, p_player uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_coach IS NOT NULL AND p_player IS NOT NULL AND p_coach <> p_player AND (
    EXISTS (
      SELECT 1 FROM academy_squad_members m JOIN academy_squads s ON s.id = m.squad_id
      WHERE s.coach_id = p_coach AND m.player_id = p_player
    )
    OR EXISTS (
      SELECT 1 FROM coaching_bookings b
      WHERE b.coach_user_id = p_coach AND b.player_user_id = p_player AND b.status IN ('confirmed', 'completed')
    )
  );
$$;
REVOKE ALL ON FUNCTION public.is_linked_coach(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_linked_coach(uuid, uuid) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.coach_dbs_cleared(uuid);
DROP FUNCTION IF EXISTS public.is_real_coach(uuid);
DROP FUNCTION IF EXISTS public.profile_is_under_18(uuid);
DROP INDEX IF EXISTS public.dbs_checks_user_status_idx;
