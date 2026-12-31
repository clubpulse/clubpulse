-- Close the junior stills read for linked coaches.
-- 20261230000001 let any linked coach read analysis-stills. The parent policy and the app stillsAllowed()
-- check already require photo consent for juniors. A linked coach may read a junior's stills only when
-- photo consent is given. Unknown age is treated as under 18, matching profile_is_under_18.
-- Players still read their own folder. Verified parents still need photo consent. Coaches of known adults
-- keep the linked-coach read. Do not edit the already-applied 20261230000001 file.
-- Apply separately. Do not apply from CI.

CREATE OR REPLACE FUNCTION public.coach_may_read_analysis_stills(p_coach uuid, p_player uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_coach IS NULL OR p_player IS NULL THEN
    RETURN false;
  END IF;
  IF NOT public.is_linked_coach(p_coach, p_player) THEN
    RETURN false;
  END IF;
  -- Known adults keep the linked-coach read. Juniors, and anyone whose age is unknown, need photo consent.
  IF NOT public.profile_is_under_18(p_player) THEN
    RETURN true;
  END IF;
  RETURN EXISTS (
    SELECT 1
    FROM public.child_profiles c
    WHERE c.linked_user_id = p_player
      AND c.photo_consent IS TRUE
  );
END;
$$;

REVOKE ALL ON FUNCTION public.coach_may_read_analysis_stills(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.coach_may_read_analysis_stills(uuid, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS analysis_stills_coach_read ON storage.objects;
CREATE POLICY analysis_stills_coach_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'analysis-stills'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
      THEN public.coach_may_read_analysis_stills((SELECT auth.uid()), ((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );
