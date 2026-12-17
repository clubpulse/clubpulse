-- SHIFTUP initial setup (the /onboarding flow): the answers it collects, and when a person finished it.
-- Additive only. Nothing existing is changed or dropped. Safe to run more than once.
--
-- Everyone who already has an account is marked as having finished setup, so nobody active is sent to it on their
-- next sign-in. Only accounts created after this runs (onboarding_completed_at IS NULL) are taken to /onboarding.
-- The app treats a failed lookup of this column as "finished", so deploying before this is applied blocks no one.
--
-- Not applied to production by being merged. A human applies it after review and a backup.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS batting_order text,
  ADD COLUMN IF NOT EXISTS bowling_arm text,
  ADD COLUMN IF NOT EXISTS bowling_type text,
  ADD COLUMN IF NOT EXISTS keeps_wicket boolean,
  ADD COLUMN IF NOT EXISTS player_goals text[],
  ADD COLUMN IF NOT EXISTS preferred_units text NOT NULL DEFAULT 'metric',
  ADD COLUMN IF NOT EXISTS club_or_academy text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_batting_order_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_batting_order_check CHECK (batting_order IS NULL OR batting_order IN ('top', 'middle', 'lower'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_bowling_arm_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_bowling_arm_check CHECK (bowling_arm IS NULL OR bowling_arm IN ('right', 'left', 'ambidextrous', 'none'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_bowling_type_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_bowling_type_check CHECK (bowling_type IS NULL OR bowling_type IN ('fast', 'medium', 'off_spin', 'leg_spin', 'mystery', 'none'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_preferred_units_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_preferred_units_check CHECK (preferred_units IN ('metric', 'imperial'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_player_goals_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_player_goals_check CHECK (player_goals IS NULL OR cardinality(player_goals) <= 3);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_club_or_academy_len_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_club_or_academy_len_check CHECK (club_or_academy IS NULL OR char_length(club_or_academy) <= 120);
  END IF;
END $$;

-- Existing accounts are done. Runs only for rows that have not been marked, so a second run changes nothing.
UPDATE public.profiles SET onboarding_completed_at = now() WHERE onboarding_completed_at IS NULL;

-- The sign-up trigger creates profiles without this column, so new accounts start with NULL and are taken to /onboarding.
-- The server writes these columns with the service role (POST /api/onboarding), which validates every value.
