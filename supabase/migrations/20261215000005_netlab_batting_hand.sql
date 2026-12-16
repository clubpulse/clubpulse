-- Net Lab: the batter's hand. A player says whether they bat right or left handed on their own profile; when a session starts, the batter's hand is copied
-- into the session's `format` (key batterHand) so both players see the same replay, even if the profile is changed later. Additive only.

ALTER TABLE public.netlab_profiles ADD COLUMN IF NOT EXISTS batting_hand text NOT NULL DEFAULT 'RHB';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'netlab_profiles_batting_hand_check') THEN
    ALTER TABLE public.netlab_profiles ADD CONSTRAINT netlab_profiles_batting_hand_check CHECK (batting_hand IN ('RHB', 'LHB'));
  END IF;
END $$;

-- A player can change their own hand and nothing else on the row (the totals stay server-only)
GRANT UPDATE (batting_hand) ON public.netlab_profiles TO authenticated;
DROP POLICY IF EXISTS netlab_profiles_update_hand ON public.netlab_profiles;
CREATE POLICY netlab_profiles_update_hand ON public.netlab_profiles FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- The creator of a session cannot read the other player's profile (row level security), so the copy is made here, by the database, as the owner
CREATE OR REPLACE FUNCTION public.netlab_snapshot_hand() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE hand text;
BEGIN
  SELECT p.batting_hand INTO hand FROM public.netlab_profiles p WHERE p.user_id = NEW.batter_id;
  NEW.format := COALESCE(NEW.format, '{}'::jsonb) || jsonb_build_object('batterHand', COALESCE(hand, 'RHB'));
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.netlab_snapshot_hand() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_snapshot_hand() TO authenticated, service_role;

DROP TRIGGER IF EXISTS netlab_sessions_hand ON public.netlab_sessions;
CREATE TRIGGER netlab_sessions_hand BEFORE INSERT ON public.netlab_sessions FOR EACH ROW EXECUTE FUNCTION public.netlab_snapshot_hand();
