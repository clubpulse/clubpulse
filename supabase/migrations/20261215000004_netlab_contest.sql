-- Net Lab contest (phase 1): bowler vs batter over 6, 12 or 18 balls, called by the phone.
--
-- Tables: netlab_profiles, netlab_sessions, netlab_fields, netlab_balls. Additive only: nothing existing is changed.
-- Clips stay on the device (or in the private net-lab-clips bucket); a ball row holds a path or a frame number, never video.
-- The feature is behind NEXT_PUBLIC_NETLAB_CONTEST_ENABLED, so the tables are unused until the flag is on.
--
-- Access: the two players of a session can read it. Only the player whose phone runs the session (created_by) writes it,
-- and only if net_lab_may_store (under-18 safeguarding, from the Net Lab migration) allows them. Profile totals are written by the server only.
-- Not applied to production by being merged. A human applies it after a backup. Safe to run more than once.

-- 1. Profiles: totals that both players' history screens read. The server updates them; a player can only create their own empty row.
CREATE TABLE IF NOT EXISTS public.netlab_profiles (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  bowling_points  integer NOT NULL DEFAULT 0 CHECK (bowling_points >= 0),
  batting_points  integer NOT NULL DEFAULT 0 CHECK (batting_points >= 0),
  sessions_bowled integer NOT NULL DEFAULT 0 CHECK (sessions_bowled >= 0),
  sessions_batted integer NOT NULL DEFAULT 0 CHECK (sessions_batted >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- 2. Sessions
CREATE TABLE IF NOT EXISTS public.netlab_sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bowler_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batter_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_by   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_balls  smallint NOT NULL DEFAULT 6 CHECK (total_balls IN (6, 12, 18)),
  -- Wide guideline, boundary radius and the like (src/lib/net-lab/contest/types.ts Format); small and validated in the app
  format       jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(format) = 'object' AND length(format::text) <= 2000),
  status       text NOT NULL DEFAULT 'setup' CHECK (status IN ('setup', 'live', 'done')),
  -- End card: winner, runs per ball, dot %, boundaries, wickets
  result       jsonb CHECK (result IS NULL OR (jsonb_typeof(result) = 'object' AND length(result::text) <= 8000)),
  started_at   timestamptz,
  ended_at     timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (created_by = bowler_id OR created_by = batter_id)
);
CREATE INDEX IF NOT EXISTS netlab_sessions_bowler_idx ON public.netlab_sessions (bowler_id, created_at DESC);
CREATE INDEX IF NOT EXISTS netlab_sessions_batter_idx ON public.netlab_sessions (batter_id, created_at DESC);

-- 3. The field, set once by the bowler: 9 fielders, the keeper and the bowler
CREATE TABLE IF NOT EXISTS public.netlab_fields (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  uuid NOT NULL UNIQUE REFERENCES public.netlab_sessions(id) ON DELETE CASCADE,
  created_by  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preset      text CHECK (preset IS NULL OR preset IN ('attacking', 'balanced', 'defensive', 't20-death')),
  -- [{ id, role, x, y }] in the ground frame (metres)
  fielders    jsonb NOT NULL CHECK (jsonb_typeof(fielders) = 'array' AND jsonb_array_length(fielders) = 11 AND length(fielders::text) <= 6000),
  boundary_m  numeric NOT NULL DEFAULT 65 CHECK (boundary_m BETWEEN 30 AND 100),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 4. One row per ball: the inputs the engine was given, the call it made, and whether the players accepted it
CREATE TABLE IF NOT EXISTS public.netlab_balls (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      uuid NOT NULL REFERENCES public.netlab_sessions(id) ON DELETE CASCADE,
  created_by      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ball_index      smallint NOT NULL CHECK (ball_index >= 0 AND ball_index < 60),
  outcome         text NOT NULL CHECK (outcome IN ('no-ball', 'wide', 'dot', '1', '2', '3', '4', '6', 'bowled', 'caught', 'lbw')),
  extras_no_ball  boolean NOT NULL DEFAULT false,
  extras_wide     boolean NOT NULL DEFAULT false,
  runs_off_bat    smallint NOT NULL DEFAULT 0 CHECK (runs_off_bat BETWEEN 0 AND 6),
  total_runs      smallint NOT NULL DEFAULT 0 CHECK (total_runs BETWEEN 0 AND 8),
  wicket          text CHECK (wicket IS NULL OR wicket IN ('bowled', 'caught', 'lbw')),
  reason          text CHECK (reason IS NULL OR char_length(reason) <= 240),
  confidence      numeric NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  -- accepted = the players agreed (or the call was confident); a replayed call keeps the count
  accepted        boolean NOT NULL DEFAULT true,
  replays         smallint NOT NULL DEFAULT 0 CHECK (replays >= 0 AND replays < 10),
  -- Tracker ball story, front-foot reading and shot exit as given to the engine. Numbers only, no media.
  inputs          jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(inputs) = 'object' AND length(inputs::text) <= 6000),
  -- References to evidence kept on the device or in the private bucket: { landingFrame, clipPath }
  evidence        jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(evidence) = 'object' AND length(evidence::text) <= 1000),
  source          text NOT NULL DEFAULT 'tracker' CHECK (source IN ('tracker', 'manual')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, ball_index)
);
CREATE INDEX IF NOT EXISTS netlab_balls_session_idx ON public.netlab_balls (session_id, ball_index);

-- 5. Who is in a session. Used by the read policies; a function so the policies do not read each other's tables.
CREATE OR REPLACE FUNCTION public.netlab_is_participant(sid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.netlab_sessions s
    WHERE s.id = sid AND (s.bowler_id = auth.uid() OR s.batter_id = auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.netlab_is_participant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_is_participant(uuid) TO authenticated, service_role;

-- Whether this person runs the session (the phone on the tripod)
CREATE OR REPLACE FUNCTION public.netlab_is_creator(sid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (SELECT 1 FROM public.netlab_sessions s WHERE s.id = sid AND s.created_by = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.netlab_is_creator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_is_creator(uuid) TO authenticated, service_role;

-- 6. Guard: the writer is the signed-in creator, is one of the two players, and may store (under-18 rule)
CREATE OR REPLACE FUNCTION public.netlab_guard_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- the server (service role) writes totals and results
  END IF;
  IF NEW.created_by IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'netlab_owner' USING ERRCODE = '42501';
  END IF;
  IF NOT public.net_lab_may_store(NEW.created_by) THEN
    RAISE EXCEPTION 'netlab_consent' USING ERRCODE = '42501';
  END IF;
  IF TG_TABLE_NAME = 'netlab_sessions' THEN
    IF NEW.created_by <> NEW.bowler_id AND NEW.created_by <> NEW.batter_id THEN
      RAISE EXCEPTION 'netlab_participant' USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT public.netlab_is_creator(NEW.session_id) THEN
      RAISE EXCEPTION 'netlab_session' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.netlab_guard_write() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.netlab_guard_write() TO authenticated, service_role;

DROP TRIGGER IF EXISTS netlab_sessions_guard ON public.netlab_sessions;
CREATE TRIGGER netlab_sessions_guard BEFORE INSERT OR UPDATE ON public.netlab_sessions FOR EACH ROW EXECUTE FUNCTION public.netlab_guard_write();
DROP TRIGGER IF EXISTS netlab_fields_guard ON public.netlab_fields;
CREATE TRIGGER netlab_fields_guard BEFORE INSERT OR UPDATE ON public.netlab_fields FOR EACH ROW EXECUTE FUNCTION public.netlab_guard_write();
DROP TRIGGER IF EXISTS netlab_balls_guard ON public.netlab_balls;
CREATE TRIGGER netlab_balls_guard BEFORE INSERT OR UPDATE ON public.netlab_balls FOR EACH ROW EXECUTE FUNCTION public.netlab_guard_write();

-- 7. Row level security. anon has nothing. Players read their own sessions; the creator writes them.
ALTER TABLE public.netlab_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.netlab_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.netlab_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.netlab_balls ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.netlab_profiles, public.netlab_sessions, public.netlab_fields, public.netlab_balls FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.netlab_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.netlab_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.netlab_sessions, public.netlab_fields, public.netlab_balls TO authenticated, service_role;

DROP POLICY IF EXISTS netlab_profiles_select ON public.netlab_profiles;
CREATE POLICY netlab_profiles_select ON public.netlab_profiles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
-- A player can create their own empty row; totals are changed by the server only
DROP POLICY IF EXISTS netlab_profiles_insert ON public.netlab_profiles;
CREATE POLICY netlab_profiles_insert ON public.netlab_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND bowling_points = 0 AND batting_points = 0 AND sessions_bowled = 0 AND sessions_batted = 0);

DROP POLICY IF EXISTS netlab_sessions_select ON public.netlab_sessions;
CREATE POLICY netlab_sessions_select ON public.netlab_sessions FOR SELECT TO authenticated
  USING (bowler_id = (SELECT auth.uid()) OR batter_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS netlab_sessions_insert ON public.netlab_sessions;
CREATE POLICY netlab_sessions_insert ON public.netlab_sessions FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND (bowler_id = (SELECT auth.uid()) OR batter_id = (SELECT auth.uid())) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_sessions_update ON public.netlab_sessions;
CREATE POLICY netlab_sessions_update ON public.netlab_sessions FOR UPDATE TO authenticated
  USING (created_by = (SELECT auth.uid()))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_sessions_delete ON public.netlab_sessions;
CREATE POLICY netlab_sessions_delete ON public.netlab_sessions FOR DELETE TO authenticated USING (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS netlab_fields_select ON public.netlab_fields;
CREATE POLICY netlab_fields_select ON public.netlab_fields FOR SELECT TO authenticated USING (public.netlab_is_participant(session_id));
DROP POLICY IF EXISTS netlab_fields_insert ON public.netlab_fields;
CREATE POLICY netlab_fields_insert ON public.netlab_fields FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_fields_update ON public.netlab_fields;
CREATE POLICY netlab_fields_update ON public.netlab_fields FOR UPDATE TO authenticated
  USING (public.netlab_is_creator(session_id))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_fields_delete ON public.netlab_fields;
CREATE POLICY netlab_fields_delete ON public.netlab_fields FOR DELETE TO authenticated USING (public.netlab_is_creator(session_id));

DROP POLICY IF EXISTS netlab_balls_select ON public.netlab_balls;
CREATE POLICY netlab_balls_select ON public.netlab_balls FOR SELECT TO authenticated USING (public.netlab_is_participant(session_id));
DROP POLICY IF EXISTS netlab_balls_insert ON public.netlab_balls;
CREATE POLICY netlab_balls_insert ON public.netlab_balls FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_balls_update ON public.netlab_balls;
CREATE POLICY netlab_balls_update ON public.netlab_balls FOR UPDATE TO authenticated
  USING (public.netlab_is_creator(session_id))
  WITH CHECK (created_by = (SELECT auth.uid()) AND public.netlab_is_creator(session_id) AND public.net_lab_may_store((SELECT auth.uid())));
DROP POLICY IF EXISTS netlab_balls_delete ON public.netlab_balls;
CREATE POLICY netlab_balls_delete ON public.netlab_balls FOR DELETE TO authenticated USING (public.netlab_is_creator(session_id));
