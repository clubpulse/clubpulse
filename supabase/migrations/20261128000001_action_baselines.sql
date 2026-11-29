-- A bowler's baseline action, for "what changed" checks on a new clip.
--
-- STAGING ONLY until it is applied on purpose. Not applied to production by this file being merged.
-- Idempotent. Reads no video and calls no pose model. Pose frames are never stored here: only the
-- numbers worked out from each clip (per-phase averages and the headline measures).
--
-- Who can see it:
--   * the player: their own rows, full access
--   * a club coach: read only, and only when the player has chosen to share their baseline, the coach
--     is an active coach in a club the player is an active member of, and the player is not a junior.
--     This is the same coach role (club_members.role = 'coach') the rest of the app uses; no new role.
--   * nobody else, including club admins. anon has no access.

CREATE TABLE IF NOT EXISTS public.action_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'bowling' CHECK (mode = 'bowling'),
  hand TEXT NOT NULL CHECK (hand IN ('right', 'left')),
  shared_with_coach BOOLEAN NOT NULL DEFAULT FALSE,
  -- Per-phase averages and spread, and per-metric statistics, built from the clips below.
  summary JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, mode, hand)
);

CREATE TABLE IF NOT EXISTS public.action_baseline_clips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  baseline_id UUID NOT NULL REFERENCES public.action_baselines(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The saved 3D estimate this clip came from, if it was saved. Not a foreign key: that table is not
  -- part of every environment.
  pose_frames_id UUID,
  -- Key frames, per-phase features and metrics for the clip (no landmarks).
  clip JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS action_baseline_clips_baseline_idx ON public.action_baseline_clips (baseline_id);

-- A baseline uses three to five clips; the app enforces the three, the table holds the five.
CREATE OR REPLACE FUNCTION public.action_baseline_clip_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.action_baseline_clips WHERE baseline_id = NEW.baseline_id) >= 5 THEN
    RAISE EXCEPTION 'A baseline uses at most 5 clips' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS action_baseline_clip_limit ON public.action_baseline_clips;
CREATE TRIGGER action_baseline_clip_limit
  BEFORE INSERT ON public.action_baseline_clips
  FOR EACH ROW EXECUTE FUNCTION public.action_baseline_clip_limit();

-- True when the signed-in user is an active club coach in a club that the owner is an active, non-junior member of.
CREATE OR REPLACE FUNCTION public.coach_can_view_action_baseline(p_owner UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.club_members coach
    JOIN public.club_members player ON player.club_id = coach.club_id
    WHERE coach.user_id = auth.uid()
      AND coach.role = 'coach'
      AND coach.is_active
      AND player.user_id = p_owner
      AND player.is_active
      AND COALESCE(player.is_junior, FALSE) = FALSE
  );
$$;

REVOKE ALL ON FUNCTION public.coach_can_view_action_baseline(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.coach_can_view_action_baseline(UUID) TO authenticated, service_role;

ALTER TABLE public.action_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_baseline_clips ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.action_baselines FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.action_baseline_clips FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.action_baselines TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.action_baseline_clips TO authenticated;
GRANT ALL ON public.action_baselines TO service_role;
GRANT ALL ON public.action_baseline_clips TO service_role;

DROP POLICY IF EXISTS action_baselines_select ON public.action_baselines;
CREATE POLICY action_baselines_select ON public.action_baselines
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (shared_with_coach AND public.coach_can_view_action_baseline(user_id)));

DROP POLICY IF EXISTS action_baselines_insert ON public.action_baselines;
CREATE POLICY action_baselines_insert ON public.action_baselines
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS action_baselines_update ON public.action_baselines;
CREATE POLICY action_baselines_update ON public.action_baselines
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS action_baselines_delete ON public.action_baselines;
CREATE POLICY action_baselines_delete ON public.action_baselines
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS action_baseline_clips_select ON public.action_baseline_clips;
CREATE POLICY action_baseline_clips_select ON public.action_baseline_clips
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.action_baselines b
      WHERE b.id = action_baseline_clips.baseline_id
        AND b.shared_with_coach
        AND public.coach_can_view_action_baseline(b.user_id)
    )
  );

DROP POLICY IF EXISTS action_baseline_clips_insert ON public.action_baseline_clips;
CREATE POLICY action_baseline_clips_insert ON public.action_baseline_clips
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.action_baselines b WHERE b.id = baseline_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS action_baseline_clips_delete ON public.action_baseline_clips;
CREATE POLICY action_baseline_clips_delete ON public.action_baseline_clips
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());
