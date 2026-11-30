-- Follow-up to 20261128000001. Not applied to production by this file being merged.
-- Idempotent. Two guards the first migration left open:
--   * the same saved clip (pose_frames_id) cannot be marked twice on one baseline
--   * concurrent inserts cannot both pass the five-clip count

CREATE UNIQUE INDEX IF NOT EXISTS action_baseline_clips_pose_frames_uidx
  ON public.action_baseline_clips (baseline_id, pose_frames_id)
  WHERE pose_frames_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.action_baseline_clip_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Serialise inserts for this baseline. Without the lock, two transactions can both
  -- count four clips and both insert, and the baseline is then stuck over the limit.
  PERFORM 1 FROM public.action_baselines WHERE id = NEW.baseline_id FOR UPDATE;
  IF (SELECT COUNT(*) FROM public.action_baseline_clips WHERE baseline_id = NEW.baseline_id) >= 5 THEN
    RAISE EXCEPTION 'A baseline uses at most 5 clips' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
