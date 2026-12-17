-- Technique sessions: one session holds many balls or videos, and ends with a Coach AI report.
-- Additive and idempotent. Existing analysis rows keep working with session_id null (they show as one-ball sessions).
-- NOT applied by the app or by Claude. Review, then apply.

CREATE TABLE IF NOT EXISTS public.technique_sessions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text,
  mode        text,
  hand        text,
  started_at  timestamptz NOT NULL DEFAULT now(),
  ended_at    timestamptz,
  ball_count  integer     NOT NULL DEFAULT 0,
  avg_mark    integer,
  best_mark   integer,
  report_json jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS technique_sessions_user_started_idx
  ON public.technique_sessions (user_id, started_at DESC);

ALTER TABLE public.technique_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "technique_sessions_select_own" ON public.technique_sessions;
CREATE POLICY "technique_sessions_select_own" ON public.technique_sessions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "technique_sessions_insert_own" ON public.technique_sessions;
CREATE POLICY "technique_sessions_insert_own" ON public.technique_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "technique_sessions_update_own" ON public.technique_sessions;
CREATE POLICY "technique_sessions_update_own" ON public.technique_sessions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "technique_sessions_delete_own" ON public.technique_sessions;
CREATE POLICY "technique_sessions_delete_own" ON public.technique_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Each analysed ball can belong to a session. Deleting a session keeps the balls.
ALTER TABLE public.analysis_results
  ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES public.technique_sessions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS analysis_results_user_session_idx
  ON public.analysis_results (user_id, session_id);
