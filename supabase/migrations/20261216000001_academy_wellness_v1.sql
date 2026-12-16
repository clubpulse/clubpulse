-- SHIFTUP Academy and Wellness v1 (content v1).
--
--   1. profiles.age_years: whole years, asked once, used for the age band and the ECB workload tables.
--   2. academy_lessons: the lesson ids of content v1 and their level. Foundation is written; Club and Performance
--      are placeholders (written = false) and cannot be completed yet.
--   3. academy_lesson_progress: one row per player and lesson. passed is computed by a trigger from the rule
--      theory_done AND practical_done AND score >= 70, so no client and no API route can set it by hand.
--      A lesson in a level that is still locked cannot be written. Retries are unlimited; score is the best attempt.
--   4. academy_level_unlocked(): Foundation is open; Club opens when every written Foundation lesson has passed;
--      Performance opens when every Club lesson has passed.
--   5. junior_film_consents: a parent or guardian agrees before an under 13 films a clip. Written by the server.
--   6. is_linked_coach() and read policies so a clip or analysis result is readable by the player and the
--      player's linked coach only (a coach in a squad with the player, or with a confirmed or completed booking).
--   7. analysis_results accepts throw, catch and ground_fielding, and can carry the lesson id and the 0 to 100 score.
--
-- Production Supabase only (www.shiftup.club). Not applied by the code change. Apply by hand after a backup.
-- Sorts after 20261215000003. No other migration uses version 20261216000001.
-- Roll back: supabase/rollbacks/20261216000001_academy_wellness_v1.down.sql

-- 1. Age in years
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS age_years smallint;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_age_years_range;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_age_years_range CHECK (age_years IS NULL OR age_years BETWEEN 8 AND 99);

-- 2. Lessons
CREATE TABLE IF NOT EXISTS public.academy_lessons (
  lesson_id text PRIMARY KEY,
  level     text NOT NULL CHECK (level IN ('foundation', 'club', 'performance')),
  track     text NOT NULL CHECK (track IN ('batting', 'bowling', 'fielding', 'gamesense')),
  written   boolean NOT NULL DEFAULT false,
  position  smallint NOT NULL
);
ALTER TABLE public.academy_lessons ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS academy_lessons_read ON public.academy_lessons;
CREATE POLICY academy_lessons_read ON public.academy_lessons FOR SELECT TO authenticated USING (true);
REVOKE INSERT, UPDATE, DELETE ON public.academy_lessons FROM PUBLIC, anon, authenticated;

INSERT INTO public.academy_lessons (lesson_id, level, track, written, position) VALUES
  ('academy.foundation.batting.L1', 'foundation', 'batting', true, 1),
  ('academy.foundation.batting.L2', 'foundation', 'batting', true, 2),
  ('academy.foundation.batting.L3', 'foundation', 'batting', true, 3),
  ('academy.foundation.batting.L4', 'foundation', 'batting', true, 4),
  ('academy.foundation.batting.L5', 'foundation', 'batting', true, 5),
  ('academy.foundation.bowling.L1', 'foundation', 'bowling', true, 6),
  ('academy.foundation.bowling.L2', 'foundation', 'bowling', true, 7),
  ('academy.foundation.bowling.L3', 'foundation', 'bowling', true, 8),
  ('academy.foundation.bowling.L4', 'foundation', 'bowling', true, 9),
  ('academy.foundation.bowling.L5', 'foundation', 'bowling', true, 10),
  ('academy.foundation.fielding.L1', 'foundation', 'fielding', true, 11),
  ('academy.foundation.fielding.L2', 'foundation', 'fielding', true, 12),
  ('academy.foundation.fielding.L3', 'foundation', 'fielding', true, 13),
  ('academy.foundation.fielding.L4', 'foundation', 'fielding', true, 14),
  ('academy.foundation.fielding.L5', 'foundation', 'fielding', true, 15),
  ('academy.foundation.gamesense.L1', 'foundation', 'gamesense', true, 16),
  ('academy.foundation.gamesense.L2', 'foundation', 'gamesense', true, 17),
  ('academy.foundation.gamesense.L3', 'foundation', 'gamesense', true, 18),
  ('academy.foundation.gamesense.L4', 'foundation', 'gamesense', true, 19),
  ('academy.foundation.gamesense.L5', 'foundation', 'gamesense', true, 20),
  ('academy.club.batting.L1', 'club', 'batting', false, 21),
  ('academy.club.batting.L2', 'club', 'batting', false, 22),
  ('academy.club.batting.L3', 'club', 'batting', false, 23),
  ('academy.club.batting.L4', 'club', 'batting', false, 24),
  ('academy.club.batting.L5', 'club', 'batting', false, 25),
  ('academy.club.bowling.L1', 'club', 'bowling', false, 26),
  ('academy.club.bowling.L2', 'club', 'bowling', false, 27),
  ('academy.club.bowling.L3', 'club', 'bowling', false, 28),
  ('academy.club.bowling.L4', 'club', 'bowling', false, 29),
  ('academy.club.bowling.L5', 'club', 'bowling', false, 30),
  ('academy.club.fielding.L1', 'club', 'fielding', false, 31),
  ('academy.club.fielding.L2', 'club', 'fielding', false, 32),
  ('academy.club.fielding.L3', 'club', 'fielding', false, 33),
  ('academy.club.fielding.L4', 'club', 'fielding', false, 34),
  ('academy.club.fielding.L5', 'club', 'fielding', false, 35),
  ('academy.club.gamesense.L1', 'club', 'gamesense', false, 36),
  ('academy.club.gamesense.L2', 'club', 'gamesense', false, 37),
  ('academy.club.gamesense.L3', 'club', 'gamesense', false, 38),
  ('academy.club.gamesense.L4', 'club', 'gamesense', false, 39),
  ('academy.club.gamesense.L5', 'club', 'gamesense', false, 40),
  ('academy.performance.batting.L1', 'performance', 'batting', false, 41),
  ('academy.performance.batting.L2', 'performance', 'batting', false, 42),
  ('academy.performance.batting.L3', 'performance', 'batting', false, 43),
  ('academy.performance.batting.L4', 'performance', 'batting', false, 44),
  ('academy.performance.batting.L5', 'performance', 'batting', false, 45),
  ('academy.performance.bowling.L1', 'performance', 'bowling', false, 46),
  ('academy.performance.bowling.L2', 'performance', 'bowling', false, 47),
  ('academy.performance.bowling.L3', 'performance', 'bowling', false, 48),
  ('academy.performance.bowling.L4', 'performance', 'bowling', false, 49),
  ('academy.performance.bowling.L5', 'performance', 'bowling', false, 50),
  ('academy.performance.fielding.L1', 'performance', 'fielding', false, 51),
  ('academy.performance.fielding.L2', 'performance', 'fielding', false, 52),
  ('academy.performance.fielding.L3', 'performance', 'fielding', false, 53),
  ('academy.performance.fielding.L4', 'performance', 'fielding', false, 54),
  ('academy.performance.fielding.L5', 'performance', 'fielding', false, 55),
  ('academy.performance.gamesense.L1', 'performance', 'gamesense', false, 56),
  ('academy.performance.gamesense.L2', 'performance', 'gamesense', false, 57),
  ('academy.performance.gamesense.L3', 'performance', 'gamesense', false, 58),
  ('academy.performance.gamesense.L4', 'performance', 'gamesense', false, 59),
  ('academy.performance.gamesense.L5', 'performance', 'gamesense', false, 60)
ON CONFLICT (lesson_id) DO UPDATE SET level = EXCLUDED.level, track = EXCLUDED.track, written = EXCLUDED.written, position = EXCLUDED.position;

-- 3. Progress
CREATE TABLE IF NOT EXISTS public.academy_lesson_progress (
  player_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id       text NOT NULL REFERENCES public.academy_lessons(lesson_id),
  theory_done     boolean NOT NULL DEFAULT false,
  practical_done  boolean NOT NULL DEFAULT false,
  score           smallint CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  attempts        integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  passed          boolean NOT NULL DEFAULT false,
  passed_at       timestamptz,
  content_version text NOT NULL DEFAULT 'v1',
  updated_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS academy_lesson_progress_player_idx ON public.academy_lesson_progress (player_id);

-- Level unlock. Written lessons only: Club lessons are placeholders until their content is written, so a level with
-- no written lessons is never complete and the next level stays locked.
CREATE OR REPLACE FUNCTION public.academy_level_unlocked(p_player uuid, p_level text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT CASE p_level
    WHEN 'foundation' THEN true
    WHEN 'club' THEN
      EXISTS (SELECT 1 FROM academy_lessons WHERE level = 'foundation')
      AND NOT EXISTS (
        SELECT 1 FROM academy_lessons l
        WHERE l.level = 'foundation'
          AND NOT EXISTS (SELECT 1 FROM academy_lesson_progress p WHERE p.player_id = p_player AND p.lesson_id = l.lesson_id AND p.passed)
      )
    WHEN 'performance' THEN
      public.academy_level_unlocked(p_player, 'club')
      AND EXISTS (SELECT 1 FROM academy_lessons WHERE level = 'club')
      AND NOT EXISTS (
        SELECT 1 FROM academy_lessons l
        WHERE l.level = 'club'
          AND NOT EXISTS (SELECT 1 FROM academy_lesson_progress p WHERE p.player_id = p_player AND p.lesson_id = l.lesson_id AND p.passed)
      )
    ELSE false
  END;
$$;
REVOKE ALL ON FUNCTION public.academy_level_unlocked(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.academy_level_unlocked(uuid, text) TO authenticated, service_role;

-- Rule and lock, on every write. SECURITY INVOKER so it sees the caller; it reads only academy_ tables.
CREATE OR REPLACE FUNCTION public.academy_progress_rules()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  lesson academy_lessons%ROWTYPE;
BEGIN
  SELECT * INTO lesson FROM academy_lessons WHERE lesson_id = NEW.lesson_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown lesson %', NEW.lesson_id USING ERRCODE = '23503'; END IF;
  IF NOT lesson.written THEN RAISE EXCEPTION 'lesson % is not open yet', NEW.lesson_id USING ERRCODE = '42501'; END IF;
  IF NOT public.academy_level_unlocked(NEW.player_id, lesson.level) THEN
    RAISE EXCEPTION 'level % is locked', lesson.level USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.score IS NOT NULL AND OLD.score IS NOT NULL THEN
    NEW.score := GREATEST(NEW.score, OLD.score);  -- best attempt
  END IF;
  NEW.passed := NEW.theory_done AND NEW.practical_done AND COALESCE(NEW.score, 0) >= 70;
  IF NEW.passed AND (TG_OP = 'INSERT' OR NOT OLD.passed) THEN NEW.passed_at := now(); END IF;
  IF TG_OP = 'UPDATE' AND OLD.passed AND NOT NEW.passed THEN
    NEW.passed := true;  -- a pass is never taken back by a later, worse attempt
    NEW.passed_at := OLD.passed_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS academy_progress_rules ON public.academy_lesson_progress;
CREATE TRIGGER academy_progress_rules BEFORE INSERT OR UPDATE ON public.academy_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.academy_progress_rules();

-- 6. Linked coach. A coach is linked to a player when the coach has the player in a squad, or has a confirmed or
-- completed booking with them. Used by read policies only; it grants no write.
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

ALTER TABLE public.academy_lesson_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS academy_lesson_progress_read ON public.academy_lesson_progress;
CREATE POLICY academy_lesson_progress_read ON public.academy_lesson_progress FOR SELECT TO authenticated
  USING (player_id = (SELECT auth.uid()) OR public.is_linked_coach((SELECT auth.uid()), player_id));
-- Writes come from the server (service role). The trigger still applies to it.
REVOKE INSERT, UPDATE, DELETE ON public.academy_lesson_progress FROM PUBLIC, anon, authenticated;

-- 5. Guardian consent for under 13s
CREATE TABLE IF NOT EXISTS public.junior_film_consents (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  guardian_name    text NOT NULL CHECK (char_length(btrim(guardian_name)) BETWEEN 2 AND 120),
  guardian_contact text NOT NULL CHECK (char_length(btrim(guardian_contact)) BETWEEN 3 AND 200),
  method           text NOT NULL CHECK (method IN ('on_device', 'parent_account')),
  consent_text     text NOT NULL DEFAULT 'v1',
  consented_at     timestamptz NOT NULL DEFAULT now(),
  revoked_at       timestamptz
);
CREATE INDEX IF NOT EXISTS junior_film_consents_player_idx ON public.junior_film_consents (player_id, consented_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS junior_film_consents_one_active ON public.junior_film_consents (player_id) WHERE revoked_at IS NULL;
ALTER TABLE public.junior_film_consents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS junior_film_consents_read ON public.junior_film_consents;
CREATE POLICY junior_film_consents_read ON public.junior_film_consents FOR SELECT TO authenticated
  USING (player_id = (SELECT auth.uid()));
-- Evidence, written by the server only. Nobody edits it through the API; a revoke is written by the server too.
REVOKE INSERT, UPDATE, DELETE ON public.junior_film_consents FROM PUBLIC, anon, authenticated;

-- 7. Analysis types and the lesson score
ALTER TABLE public.analysis_results DROP CONSTRAINT IF EXISTS analysis_results_analysis_type_check;
ALTER TABLE public.analysis_results ADD CONSTRAINT analysis_results_analysis_type_check
  CHECK (analysis_type IN ('ball', 'pose', 'throw', 'catch', 'ground_fielding'));
ALTER TABLE public.analysis_results ADD COLUMN IF NOT EXISTS lesson_id text REFERENCES public.academy_lessons(lesson_id);
ALTER TABLE public.analysis_results ADD COLUMN IF NOT EXISTS score smallint;
ALTER TABLE public.analysis_results DROP CONSTRAINT IF EXISTS analysis_results_score_range;
ALTER TABLE public.analysis_results ADD CONSTRAINT analysis_results_score_range CHECK (score IS NULL OR score BETWEEN 0 AND 100);
CREATE INDEX IF NOT EXISTS analysis_results_lesson_idx ON public.analysis_results (user_id, lesson_id) WHERE lesson_id IS NOT NULL;

-- 6 (continued). Clips and analysis results: the player and the linked coach only.
-- Audit of the existing surfaces: highlights, action_baseline_clips, net_lab_* and analysis_results were own-row only;
-- the session-videos and net-lab-clips buckets were private and own-folder only. No row was readable by another
-- player. These add the linked coach as a reader and nothing else.
DROP POLICY IF EXISTS "Users can read their own analysis results" ON public.analysis_results;
DROP POLICY IF EXISTS analysis_results_read ON public.analysis_results;
CREATE POLICY analysis_results_read ON public.analysis_results FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_linked_coach((SELECT auth.uid()), user_id));

DROP POLICY IF EXISTS "session-videos: read own" ON storage.objects;
DROP POLICY IF EXISTS "session-videos: read own or linked coach" ON storage.objects;
CREATE POLICY "session-videos: read own or linked coach" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'session-videos'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_linked_coach((SELECT auth.uid()), CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN (storage.foldername(name))[1]::uuid END)
    )
  );

DROP POLICY IF EXISTS "net-lab-clips: read own" ON storage.objects;
DROP POLICY IF EXISTS "net-lab-clips: read own or linked coach" ON storage.objects;
CREATE POLICY "net-lab-clips: read own or linked coach" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'net-lab-clips'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_linked_coach((SELECT auth.uid()), CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN (storage.foldername(name))[1]::uuid END)
    )
  );

-- 8. Under-13 uploads need an active guardian consent, enforced where the file lands.
-- The browser uploads highlight clips straight to session-videos, and Net Lab clips go to a signed URL, so the API
-- routes alone cannot stop a request. A RESTRICTIVE policy is ANDed with whatever permissive upload policies already
-- exist on these buckets, so no existing policy name needs to be known or changed.
CREATE OR REPLACE FUNCTION public.film_consent_ok(p_player uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN p.id IS NULL THEN true
    WHEN COALESCE(date_part('year', age(p.date_of_birth))::int, p.age_years::int, 99) >= 13 THEN true
    ELSE EXISTS (SELECT 1 FROM public.junior_film_consents c WHERE c.player_id = p_player AND c.revoked_at IS NULL)
  END
  FROM (SELECT p_player AS uid) u LEFT JOIN public.profiles p ON p.id = u.uid;
$$;
REVOKE ALL ON FUNCTION public.film_consent_ok(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.film_consent_ok(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "clips: under 13 need guardian consent to upload" ON storage.objects;
CREATE POLICY "clips: under 13 need guardian consent to upload" ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (bucket_id NOT IN ('session-videos', 'net-lab-clips', 'academy-clips') OR public.film_consent_ok((SELECT auth.uid())));
DROP POLICY IF EXISTS "clips: under 13 need guardian consent to replace" ON storage.objects;
CREATE POLICY "clips: under 13 need guardian consent to replace" ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (bucket_id NOT IN ('session-videos', 'net-lab-clips', 'academy-clips') OR public.film_consent_ok((SELECT auth.uid())));

-- anon has no access to any of the new tables.
REVOKE ALL ON public.academy_lessons, public.academy_lesson_progress, public.junior_film_consents FROM PUBLIC, anon;
GRANT SELECT ON public.academy_lessons, public.academy_lesson_progress, public.junior_film_consents TO authenticated;
