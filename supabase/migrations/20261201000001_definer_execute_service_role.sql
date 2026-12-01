-- award_badge, calculate_pulse_score and recalculate_form are SECURITY DEFINER and do not
-- check the caller. Signed-in users could call them through PostgREST and skip the checks in
-- src/lib/actions/badges.ts, pulse-score.ts and form.ts.
--
-- EXECUTE is removed from PUBLIC, anon and authenticated. The service role keeps it. The server
-- actions call these with createAdminClient() only after the role and club checks. Idempotent.
--
-- Not applied to production by this file being merged. A human applies it after a backup.
--
-- Roll back (restores the previous grants; do this only if the app must call them as the user again):
--   GRANT EXECUTE ON FUNCTION public.award_badge(p_user_id uuid, p_badge_slug text, p_club_id uuid, p_reason text) TO authenticated;
--   GRANT EXECUTE ON FUNCTION public.calculate_pulse_score(p_club_id uuid) TO authenticated;
--   GRANT EXECUTE ON FUNCTION public.recalculate_form(p_user_id uuid, p_club_id uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.award_badge(p_user_id uuid, p_badge_slug text, p_club_id uuid, p_reason text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_badge(p_user_id uuid, p_badge_slug text, p_club_id uuid, p_reason text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_pulse_score(p_club_id uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_pulse_score(p_club_id uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.recalculate_form(p_user_id uuid, p_club_id uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_form(p_user_id uuid, p_club_id uuid) TO service_role;
