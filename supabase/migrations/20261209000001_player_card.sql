-- Player Card: one profile for Community and the Cricket CV, and no public CV for anyone who is not a known adult.
--
-- STAGING FIRST. Nothing here is applied to production by merging the pull request: a person applies it after a backup.
--
-- 1. community_profiles gains the cricket fields of the Player Card (role, batting and bowling style, clubs played for) and
--    a snapshot of Career Innings. They are written only by the server, after the two-step safety check, and community_*
--    tables have no client policies, so nobody can put unchecked words on a Player Card through the database API.
-- 2. community_notifications may now hold an 'applause' kind.
-- 3. A public Cricket CV link must never show a junior. is_known_adult(user) is true only with a date of birth showing 18
--    or over and no junior-marked club membership. A trigger now stops anyone from setting is_public on a CV unless the
--    owner is a known adult, whoever writes it (the app, the service role or SQL), and any CV that is public today for
--    someone who is not a known adult is made private. A CV for an adult who never entered a date of birth therefore goes
--    private until they add one (the Community needs one anyway).
--    The change is also followed the other way: when someone becomes a junior (a club_members row marked is_junior) or their
--    date of birth is removed or changed to under 18 (profiles.date_of_birth), their CV is set to not public in the same
--    statement. So a person who stops being a known adult is hidden at once, with no wait for the app or for their next save.
--    The public read policies are NOT changed: a policy that calls is_known_adult would need EXECUTE for anon, and no
--    migration may grant to anon (src/__tests__/view-rls.postgres.test.ts). Closing the gap at write time instead means
--    no public row can exist for a person who is not a known adult. The app also checks on every public read (getPublicCV).
--
-- 4. No direct client writes to the Cricket CV tables. The old "own" policies let any signed-in user insert, update and delete
--    their own rows straight through the database API, which skips the two-step check and the adults-only rule in the app. They
--    are replaced with owner SELECT only (the app reads its own CV with the user's session; public reads keep the existing
--    "public read" policies). Every write now goes through the server (src/lib/actions/cricket-cv.ts, src/lib/community/
--    player-card.ts) with the service role, which is not affected by RLS or by the revoke below.
--
-- Roll back: DROP TRIGGER cricket_cv_public_adults_only ON cricket_cv_profiles; DROP TRIGGER cricket_cv_hide_on_dob ON profiles;
--            DROP TRIGGER cricket_cv_hide_on_junior ON club_members; to allow client writes again, recreate the two "own" FOR ALL policies from 20261024000024_cricket_cv.sql and GRANT INSERT, UPDATE, DELETE on both tables to authenticated; DROP FUNCTION cricket_cv_hide_if_not_adult(); DROP FUNCTION cricket_cv_adults_only(); DROP FUNCTION is_known_adult(UUID);
--            the added columns can stay, and the 'applause' kind can stay in the check.

ALTER TABLE community_profiles
  ADD COLUMN IF NOT EXISTS primary_role TEXT CHECK (primary_role IN ('batsman','bowler','allrounder','wicketkeeper','wicketkeeper_batsman','coach','umpire')),
  ADD COLUMN IF NOT EXISTS batting_style TEXT CHECK (batting_style IN ('right_hand','left_hand')),
  ADD COLUMN IF NOT EXISTS bowling_style TEXT CHECK (bowling_style IN ('right_arm_fast','right_arm_medium','right_arm_off_spin','right_arm_leg_spin','left_arm_fast','left_arm_medium','left_arm_orthodox','left_arm_chinaman','does_not_bowl')),
  ADD COLUMN IF NOT EXISTS clubs_played_for TEXT,
  ADD COLUMN IF NOT EXISTS career_innings JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE community_notifications DROP CONSTRAINT IF EXISTS community_notifications_kind_check;
ALTER TABLE community_notifications ADD CONSTRAINT community_notifications_kind_check
  CHECK (kind IN ('connect_request','connect_accepted','parent_connection','message','guardian_request','guardian_decision','shortage_reply','parent_approval_needed','applause'));

CREATE OR REPLACE FUNCTION public.is_known_adult(p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles p WHERE p.id = p_user AND p.date_of_birth IS NOT NULL AND p.date_of_birth <= (CURRENT_DATE - INTERVAL '18 years'))
     AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.user_id = p_user AND m.is_junior = TRUE);
$$;
REVOKE ALL ON FUNCTION public.is_known_adult(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_known_adult(UUID) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_known_adult(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.cricket_cv_adults_only()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.is_public AND NOT public.is_known_adult(NEW.user_id) THEN
    NEW.is_public := FALSE;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.cricket_cv_adults_only() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cricket_cv_adults_only() FROM anon, authenticated;

DROP TRIGGER IF EXISTS cricket_cv_public_adults_only ON cricket_cv_profiles;
CREATE TRIGGER cricket_cv_public_adults_only
  BEFORE INSERT OR UPDATE ON cricket_cv_profiles
  FOR EACH ROW EXECUTE FUNCTION public.cricket_cv_adults_only();

-- A person who stops being a known adult has their CV hidden straight away. Fires on the tables that hold the two facts.
CREATE OR REPLACE FUNCTION public.cricket_cv_hide_if_not_adult()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  who UUID;
BEGIN
  IF TG_TABLE_NAME = 'profiles' THEN who := NEW.id; ELSE who := NEW.user_id; END IF;
  IF NOT public.is_known_adult(who) THEN
    UPDATE cricket_cv_profiles SET is_public = FALSE, updated_at = NOW() WHERE user_id = who AND is_public = TRUE;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.cricket_cv_hide_if_not_adult() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cricket_cv_hide_if_not_adult() FROM anon, authenticated;

DROP TRIGGER IF EXISTS cricket_cv_hide_on_dob ON profiles;
CREATE TRIGGER cricket_cv_hide_on_dob
  AFTER INSERT OR UPDATE OF date_of_birth ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.cricket_cv_hide_if_not_adult();

DROP TRIGGER IF EXISTS cricket_cv_hide_on_junior ON club_members;
CREATE TRIGGER cricket_cv_hide_on_junior
  AFTER INSERT OR UPDATE OF is_junior ON club_members
  FOR EACH ROW WHEN (NEW.is_junior = TRUE)
  EXECUTE FUNCTION public.cricket_cv_hide_if_not_adult();

UPDATE cricket_cv_profiles SET is_public = FALSE, updated_at = NOW()
 WHERE is_public = TRUE AND NOT public.is_known_adult(user_id);

-- 4. Close direct client writes
DROP POLICY IF EXISTS "cricket_cv_profiles: own" ON cricket_cv_profiles;
DROP POLICY IF EXISTS "cricket_cv_profiles: own select" ON cricket_cv_profiles;
CREATE POLICY "cricket_cv_profiles: own select" ON cricket_cv_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "cv_season_stats: own" ON cv_season_stats;
DROP POLICY IF EXISTS "cv_season_stats: own select" ON cv_season_stats;
CREATE POLICY "cv_season_stats: own select" ON cv_season_stats FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- With RLS on and no write policy a write is already refused; taking the privilege away as well makes the refusal explicit
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON cricket_cv_profiles FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON cv_season_stats FROM PUBLIC, anon, authenticated;

