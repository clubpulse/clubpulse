-- Removes everything the synthetic scenarios created. Only @example.test people and the fixed synthetic club are touched.
DO $$
DECLARE ids uuid[];
BEGIN
  SELECT coalesce(array_agg(id), '{}') INTO ids FROM auth.users WHERE email LIKE '%@example.test';
  DELETE FROM public.coaching_bookings WHERE player_user_id = ANY(ids) OR coach_user_id = ANY(ids);
  DELETE FROM public.coaching_listings WHERE coach_user_id = ANY(ids);
  DELETE FROM public.analysis_results WHERE user_id = ANY(ids);
  DELETE FROM public.technique_sessions WHERE user_id = ANY(ids);
  DELETE FROM public.consent_records WHERE parent_id = ANY(ids);
  DELETE FROM public.parent_child_links WHERE parent_id = ANY(ids);
  DELETE FROM public.child_profiles WHERE club_id = '7e570000-0000-4000-8000-000000000001';
  DELETE FROM public.user_roles WHERE user_id = ANY(ids);
  DELETE FROM public.club_members WHERE user_id = ANY(ids);
  DELETE FROM public.clubs WHERE id = '7e570000-0000-4000-8000-000000000001';
  DELETE FROM public.profiles WHERE id = ANY(ids);
END $$;
-- The accounts themselves are removed through the sign-up service by `node scripts/test-env/reset.mjs`.
