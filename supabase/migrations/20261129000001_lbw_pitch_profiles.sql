-- Pitch metadata, per-match pitch profiles and learned pitch-type priors, for the advisory LBW prediction.
--
-- NOT APPLIED. This file is a proposal for review. It is not applied to any database by being merged, and nothing in
-- the app depends on it yet (the prediction module takes its priors and profile as plain arguments). Idempotent.
--
-- What is stored: three numbers per delivery (rebound, pace kept, sideways kick, each with its variance) and how
-- much track they were measured from. No video, no ball track points and no pose data.
--
-- Who can see it:
--   * pitch_profiles and pitch_delivery_observations: the person who made the profile, and nobody else. anon has no access.
--   * pitch_type_priors: any signed-in user can read; only the service role can write. They are learned numbers, not personal data.

CREATE TABLE IF NOT EXISTS public.pitch_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  club_id UUID REFERENCES public.clubs(id) ON DELETE SET NULL,
  -- A label for the match or net session this pitch was used for. Free text; nothing joins on it.
  session_label TEXT CHECK (session_label IS NULL OR char_length(session_label) <= 120),
  surface TEXT NOT NULL CHECK (surface IN ('turf', 'matting', 'artificial')),
  grass_cover TEXT CHECK (grass_cover IN ('none', 'light', 'full')),
  moisture TEXT CHECK (moisture IN ('dry', 'normal', 'damp')),
  wear TEXT CHECK (wear IN ('new', 'used', 'worn')),
  ground_id TEXT CHECK (ground_id IS NULL OR char_length(ground_id) <= 80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pitch_profiles_user_idx ON public.pitch_profiles (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.pitch_delivery_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.pitch_profiles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bowler_class TEXT NOT NULL CHECK (bowler_class IN ('pace', 'spin')),
  -- What the ball did at the bounce, measured from this delivery's own track (never from a prior).
  rebound NUMERIC NOT NULL CHECK (rebound > 0 AND rebound < 2),
  pace_retention NUMERIC NOT NULL CHECK (pace_retention > 0 AND pace_retention < 1.5),
  lateral_kick NUMERIC NOT NULL CHECK (lateral_kick > -2 AND lateral_kick < 2),
  rebound_var NUMERIC NOT NULL CHECK (rebound_var >= 0),
  pace_retention_var NUMERIC NOT NULL CHECK (pace_retention_var >= 0),
  lateral_kick_var NUMERIC NOT NULL CHECK (lateral_kick_var >= 0),
  post_frames INTEGER NOT NULL CHECK (post_frames >= 0),
  bounce_to_pad NUMERIC NOT NULL CHECK (bounce_to_pad >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pitch_delivery_observations_profile_idx ON public.pitch_delivery_observations (profile_id, created_at);

-- A session is a few dozen deliveries; stop one profile growing without limit.
CREATE OR REPLACE FUNCTION public.pitch_observation_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.pitch_delivery_observations WHERE profile_id = NEW.profile_id) >= 500 THEN
    RAISE EXCEPTION 'A pitch profile holds at most 500 deliveries' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pitch_observation_limit ON public.pitch_delivery_observations;
CREATE TRIGGER pitch_observation_limit
  BEFORE INSERT ON public.pitch_delivery_observations
  FOR EACH ROW EXECUTE FUNCTION public.pitch_observation_limit();

-- Priors learned per kind of pitch and kind of bowler. level 'class' has no pitch columns, 'surface' has the surface,
-- 'type' has all four. Each is the mean and variance, across deliveries, of the three bounce numbers.
CREATE TABLE IF NOT EXISTS public.pitch_type_priors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level TEXT NOT NULL CHECK (level IN ('class', 'surface', 'type')),
  bowler_class TEXT NOT NULL CHECK (bowler_class IN ('pace', 'spin')),
  surface TEXT CHECK (surface IN ('turf', 'matting', 'artificial')),
  grass_cover TEXT CHECK (grass_cover IN ('none', 'light', 'full')),
  moisture TEXT CHECK (moisture IN ('dry', 'normal', 'damp')),
  wear TEXT CHECK (wear IN ('new', 'used', 'worn')),
  n INTEGER NOT NULL CHECK (n >= 1),
  rebound_mean NUMERIC NOT NULL,
  rebound_var NUMERIC NOT NULL CHECK (rebound_var > 0),
  pace_retention_mean NUMERIC NOT NULL,
  pace_retention_var NUMERIC NOT NULL CHECK (pace_retention_var > 0),
  lateral_kick_mean NUMERIC NOT NULL,
  lateral_kick_var NUMERIC NOT NULL CHECK (lateral_kick_var > 0),
  -- Where the numbers came from. 'synthetic' until there are measured deliveries from real pitches.
  source TEXT NOT NULL DEFAULT 'synthetic' CHECK (source IN ('synthetic', 'measured')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((level = 'class' AND surface IS NULL AND grass_cover IS NULL AND moisture IS NULL AND wear IS NULL)
      OR (level = 'surface' AND surface IS NOT NULL AND grass_cover IS NULL AND moisture IS NULL AND wear IS NULL)
      OR (level = 'type' AND surface IS NOT NULL AND grass_cover IS NOT NULL AND moisture IS NOT NULL AND wear IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS pitch_type_priors_key_idx ON public.pitch_type_priors
  (level, bowler_class, COALESCE(surface, ''), COALESCE(grass_cover, ''), COALESCE(moisture, ''), COALESCE(wear, ''));

ALTER TABLE public.pitch_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitch_delivery_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitch_type_priors ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.pitch_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.pitch_delivery_observations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.pitch_type_priors FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pitch_profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.pitch_delivery_observations TO authenticated;
GRANT SELECT ON public.pitch_type_priors TO authenticated;
GRANT ALL ON public.pitch_profiles TO service_role;
GRANT ALL ON public.pitch_delivery_observations TO service_role;
GRANT ALL ON public.pitch_type_priors TO service_role;

DROP POLICY IF EXISTS pitch_profiles_select ON public.pitch_profiles;
CREATE POLICY pitch_profiles_select ON public.pitch_profiles FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_profiles_insert ON public.pitch_profiles;
CREATE POLICY pitch_profiles_insert ON public.pitch_profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_profiles_update ON public.pitch_profiles;
CREATE POLICY pitch_profiles_update ON public.pitch_profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_profiles_delete ON public.pitch_profiles;
CREATE POLICY pitch_profiles_delete ON public.pitch_profiles FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_observations_select ON public.pitch_delivery_observations;
CREATE POLICY pitch_observations_select ON public.pitch_delivery_observations FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_observations_insert ON public.pitch_delivery_observations;
CREATE POLICY pitch_observations_insert ON public.pitch_delivery_observations FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.pitch_profiles p WHERE p.id = profile_id AND p.user_id = auth.uid())
  );

DROP POLICY IF EXISTS pitch_observations_delete ON public.pitch_delivery_observations;
CREATE POLICY pitch_observations_delete ON public.pitch_delivery_observations FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS pitch_type_priors_select ON public.pitch_type_priors;
CREATE POLICY pitch_type_priors_select ON public.pitch_type_priors FOR SELECT TO authenticated USING (TRUE);
