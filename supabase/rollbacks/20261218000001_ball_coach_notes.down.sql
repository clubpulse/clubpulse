DROP POLICY IF EXISTS "coach-ball-notes: coach delete" ON storage.objects;
DROP POLICY IF EXISTS "coach-ball-notes: coach upload" ON storage.objects;
DROP POLICY IF EXISTS "coach-ball-notes: read" ON storage.objects;
DROP POLICY IF EXISTS technique_sessions_select_linked_coach ON public.technique_sessions;
DROP TABLE IF EXISTS public.ball_coach_notes;
DROP FUNCTION IF EXISTS public.coach_may_note_ball(uuid, uuid, uuid);
-- The coach-ball-notes bucket is left in place: delete its files in the dashboard first, then the bucket.
