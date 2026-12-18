-- Coach voice and text notes pinned to one analysed ball.
-- Additive and idempotent. NOT applied by the app or by Claude: review, then apply to PRODUCTION Supabase
-- (nzdejcuvqpebmcqahups) before testing. Roll back with supabase/rollbacks/20261218000001_ball_coach_notes.down.sql.
--
-- Who may write: a real coach or club admin (is_real_coach), linked to the player by a squad or a confirmed or
-- completed booking, with a cleared DBS check when the player is under 18 (all three are is_linked_coach), AND
-- sharing an active club with the player. The player reads their own notes and may set read_at, nothing else.

-- 1. The gate, used by the table policies and the storage policies.
CREATE OR REPLACE FUNCTION public.coach_may_note_ball(p_coach uuid, p_result uuid, p_player uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_coach IS NOT NULL AND p_result IS NOT NULL AND p_player IS NOT NULL AND p_coach <> p_player
    AND EXISTS (SELECT 1 FROM public.analysis_results r WHERE r.id = p_result AND r.user_id = p_player)
    AND public.is_linked_coach(p_coach, p_player)
    AND EXISTS (
      SELECT 1
      FROM public.club_members c
      JOIN public.club_members p ON p.club_id = c.club_id
      WHERE c.user_id = p_coach AND c.is_active IS TRUE AND c.role::text IN ('coach', 'admin', 'club_admin')
        AND p.user_id = p_player AND p.is_active IS TRUE
    );
$$;
REVOKE ALL ON FUNCTION public.coach_may_note_ball(uuid, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.coach_may_note_ball(uuid, uuid, uuid) TO authenticated, service_role;

-- 2. The notes.
CREATE TABLE IF NOT EXISTS public.ball_coach_notes (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_result_id uuid        NOT NULL REFERENCES public.analysis_results(id) ON DELETE CASCADE,
  player_id          uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coach_id           uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note_text          text        CHECK (note_text IS NULL OR char_length(note_text) BETWEEN 1 AND 500),
  audio_path         text,
  audio_duration_sec integer     CHECK (audio_duration_sec IS NULL OR audio_duration_sec BETWEEN 1 AND 60),
  read_at            timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ball_coach_notes_has_content CHECK (note_text IS NOT NULL OR audio_path IS NOT NULL),
  CONSTRAINT ball_coach_notes_audio_pair CHECK ((audio_path IS NULL) = (audio_duration_sec IS NULL))
);
CREATE INDEX IF NOT EXISTS ball_coach_notes_result_idx ON public.ball_coach_notes (analysis_result_id, created_at);
CREATE INDEX IF NOT EXISTS ball_coach_notes_player_idx ON public.ball_coach_notes (player_id, read_at);

ALTER TABLE public.ball_coach_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ball_coach_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.ball_coach_notes TO authenticated;
GRANT UPDATE (read_at) ON public.ball_coach_notes TO authenticated;
GRANT ALL ON public.ball_coach_notes TO service_role;

DROP POLICY IF EXISTS ball_coach_notes_select ON public.ball_coach_notes;
CREATE POLICY ball_coach_notes_select ON public.ball_coach_notes FOR SELECT TO authenticated
  USING (
    player_id = (SELECT auth.uid())
    OR (coach_id = (SELECT auth.uid()) AND public.coach_may_note_ball(coach_id, analysis_result_id, player_id))
  );

DROP POLICY IF EXISTS ball_coach_notes_insert ON public.ball_coach_notes;
CREATE POLICY ball_coach_notes_insert ON public.ball_coach_notes FOR INSERT TO authenticated
  WITH CHECK (
    coach_id = (SELECT auth.uid())
    AND read_at IS NULL
    AND public.coach_may_note_ball(coach_id, analysis_result_id, player_id)
  );

DROP POLICY IF EXISTS ball_coach_notes_player_read ON public.ball_coach_notes;
CREATE POLICY ball_coach_notes_player_read ON public.ball_coach_notes FOR UPDATE TO authenticated
  USING (player_id = (SELECT auth.uid()))
  WITH CHECK (player_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS ball_coach_notes_delete ON public.ball_coach_notes;
CREATE POLICY ball_coach_notes_delete ON public.ball_coach_notes FOR DELETE TO authenticated
  USING (coach_id = (SELECT auth.uid()) AND public.coach_may_note_ball(coach_id, analysis_result_id, player_id));

-- 3. A linked coach may open the technique session the notes sit in (read only). analysis_results already allows it.
DROP POLICY IF EXISTS technique_sessions_select_linked_coach ON public.technique_sessions;
CREATE POLICY technique_sessions_select_linked_coach ON public.technique_sessions FOR SELECT TO authenticated
  USING (public.is_linked_coach((SELECT auth.uid()), user_id));

-- 4. Private audio bucket. Path: <player id>/<analysis result id>/<file>. Audio only, 5 MB.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('coach-ball-notes', 'coach-ball-notes', false, 5242880, ARRAY['audio/webm', 'audio/mp4', 'audio/mpeg'])
ON CONFLICT (id) DO UPDATE
  SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "coach-ball-notes: read" ON storage.objects;
CREATE POLICY "coach-ball-notes: read" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'coach-ball-notes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.coach_may_note_ball((SELECT auth.uid()), (storage.foldername(name))[2]::uuid, (storage.foldername(name))[1]::uuid)
    )
  );

DROP POLICY IF EXISTS "coach-ball-notes: coach upload" ON storage.objects;
CREATE POLICY "coach-ball-notes: coach upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'coach-ball-notes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    AND public.coach_may_note_ball((SELECT auth.uid()), (storage.foldername(name))[2]::uuid, (storage.foldername(name))[1]::uuid)
  );

DROP POLICY IF EXISTS "coach-ball-notes: coach delete" ON storage.objects;
CREATE POLICY "coach-ball-notes: coach delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'coach-ball-notes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    AND public.coach_may_note_ball((SELECT auth.uid()), (storage.foldername(name))[2]::uuid, (storage.foldername(name))[1]::uuid)
  );
