-- Academy Cricket IQ: short knowledge bites. The bites themselves live in code (src/lib/academy/cricket-iq.ts); this
-- stores who has finished which bite, and bites a coach has set for a player.
--
--  * academy_iq_progress: one row per player per bite. A player reads, adds and updates their own rows. A coach linked to
--    the player (public.is_linked_coach: real coach, DBS for under-18s, squad or booking link) can read them.
--  * academy_iq_assignments: a linked coach sets a bite for a player with an optional short note. The player can read
--    their own and mark them done (completed_at only).
--
-- The app writes through the server, which checks the same rules. These policies are the second lock.
-- Safe to run more than once. Roll back with supabase/rollbacks/20261220000001_academy_cricket_iq.down.sql.

CREATE TABLE IF NOT EXISTS public.academy_iq_progress (
  user_id       uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bite_id       text        NOT NULL CHECK (bite_id ~ '^[a-z0-9-]{1,64}$'),
  completed_at  timestamptz NOT NULL DEFAULT now(),
  check_correct boolean     NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, bite_id)
);

CREATE TABLE IF NOT EXISTS public.academy_iq_assignments (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  player_id    uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bite_id      text        NOT NULL CHECK (bite_id ~ '^[a-z0-9-]{1,64}$'),
  note         text        CHECK (note IS NULL OR char_length(note) <= 200),
  created_at   timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CHECK (coach_id <> player_id)
);

-- One open assignment of a bite from a coach to a player at a time
CREATE UNIQUE INDEX IF NOT EXISTS academy_iq_assignments_open_idx
  ON public.academy_iq_assignments (coach_id, player_id, bite_id) WHERE completed_at IS NULL;
CREATE INDEX IF NOT EXISTS academy_iq_assignments_player_idx
  ON public.academy_iq_assignments (player_id, created_at DESC);

ALTER TABLE public.academy_iq_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_iq_assignments ENABLE ROW LEVEL SECURITY;

-- Privileges: nothing for anon; the signed-in role gets only the columns it may change
REVOKE ALL ON public.academy_iq_progress, public.academy_iq_assignments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.academy_iq_progress TO authenticated;
GRANT UPDATE (completed_at, check_correct) ON public.academy_iq_progress TO authenticated;
GRANT SELECT, INSERT ON public.academy_iq_assignments TO authenticated;
GRANT UPDATE (completed_at) ON public.academy_iq_assignments TO authenticated;
GRANT ALL ON public.academy_iq_progress, public.academy_iq_assignments TO service_role;

-- Progress
DROP POLICY IF EXISTS "academy_iq_progress: own read" ON public.academy_iq_progress;
CREATE POLICY "academy_iq_progress: own read" ON public.academy_iq_progress FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "academy_iq_progress: linked coach read" ON public.academy_iq_progress;
CREATE POLICY "academy_iq_progress: linked coach read" ON public.academy_iq_progress FOR SELECT TO authenticated
  USING (public.is_linked_coach((SELECT auth.uid()), user_id));

DROP POLICY IF EXISTS "academy_iq_progress: own insert" ON public.academy_iq_progress;
CREATE POLICY "academy_iq_progress: own insert" ON public.academy_iq_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "academy_iq_progress: own update" ON public.academy_iq_progress;
CREATE POLICY "academy_iq_progress: own update" ON public.academy_iq_progress FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- Assignments
DROP POLICY IF EXISTS "academy_iq_assignments: player read" ON public.academy_iq_assignments;
CREATE POLICY "academy_iq_assignments: player read" ON public.academy_iq_assignments FOR SELECT TO authenticated
  USING (player_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "academy_iq_assignments: linked coach read" ON public.academy_iq_assignments;
CREATE POLICY "academy_iq_assignments: linked coach read" ON public.academy_iq_assignments FOR SELECT TO authenticated
  USING (coach_id = (SELECT auth.uid()) AND public.is_linked_coach((SELECT auth.uid()), player_id));

DROP POLICY IF EXISTS "academy_iq_assignments: linked coach insert" ON public.academy_iq_assignments;
CREATE POLICY "academy_iq_assignments: linked coach insert" ON public.academy_iq_assignments FOR INSERT TO authenticated
  WITH CHECK (coach_id = (SELECT auth.uid()) AND completed_at IS NULL AND public.is_linked_coach((SELECT auth.uid()), player_id));

DROP POLICY IF EXISTS "academy_iq_assignments: player mark done" ON public.academy_iq_assignments;
CREATE POLICY "academy_iq_assignments: player mark done" ON public.academy_iq_assignments FOR UPDATE TO authenticated
  USING (player_id = (SELECT auth.uid())) WITH CHECK (player_id = (SELECT auth.uid()));
