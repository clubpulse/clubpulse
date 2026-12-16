-- Rolls back 20261216000001_academy_wellness_v1.sql. Run by hand, in the production SQL editor, after a backup.
-- Order matters: policies and columns that point at academy_lessons go first.
-- This drops all Academy v1 progress and guardian consent records. Export them first if they must be kept.

DROP POLICY IF EXISTS "net-lab-clips: read own or linked coach" ON storage.objects;
CREATE POLICY "net-lab-clips: read own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'net-lab-clips' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

DROP POLICY IF EXISTS "session-videos: read own or linked coach" ON storage.objects;
CREATE POLICY "session-videos: read own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'session-videos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS analysis_results_read ON public.analysis_results;
CREATE POLICY "Users can read their own analysis results" ON public.analysis_results FOR SELECT USING (auth.uid() = user_id);

DELETE FROM public.analysis_results WHERE analysis_type IN ('throw', 'catch', 'ground_fielding');
DROP INDEX IF EXISTS public.analysis_results_lesson_idx;
ALTER TABLE public.analysis_results DROP CONSTRAINT IF EXISTS analysis_results_score_range;
ALTER TABLE public.analysis_results DROP COLUMN IF EXISTS score;
ALTER TABLE public.analysis_results DROP COLUMN IF EXISTS lesson_id;
ALTER TABLE public.analysis_results DROP CONSTRAINT IF EXISTS analysis_results_analysis_type_check;
ALTER TABLE public.analysis_results ADD CONSTRAINT analysis_results_analysis_type_check CHECK (analysis_type IN ('ball', 'pose'));

DROP POLICY IF EXISTS "clips: under 13 need guardian consent to upload" ON storage.objects;
DROP POLICY IF EXISTS "clips: under 13 need guardian consent to replace" ON storage.objects;
DROP FUNCTION IF EXISTS public.film_consent_ok(uuid);
DROP TABLE IF EXISTS public.junior_film_consents;
DROP TRIGGER IF EXISTS academy_progress_rules ON public.academy_lesson_progress;
DROP TABLE IF EXISTS public.academy_lesson_progress;
DROP FUNCTION IF EXISTS public.academy_progress_rules();
DROP FUNCTION IF EXISTS public.academy_level_unlocked(uuid, text);
DROP FUNCTION IF EXISTS public.is_linked_coach(uuid, uuid);
DROP TABLE IF EXISTS public.academy_lessons;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_age_years_range;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS age_years;
-- Then remove 20261216000001 from supabase_migrations.schema_migrations if it was recorded.
