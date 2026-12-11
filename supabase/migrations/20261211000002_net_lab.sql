-- Net Lab: a private ball-by-ball net session.
--
-- Tables: net_lab_sessions, net_lab_balls.
-- Clips live in the private bucket net-lab-clips. The app uploads with a signed URL
-- and plays them back with a signed URL. Nothing in this bucket is public.
--
-- Under-18 safeguarding uses the same parent check as the account lock
-- (src/lib/account/lock.ts): a club junior mark or a date of birth under 18 needs a
-- verified parent or a confirmed guardian email, and a withdrawn "general participation"
-- consent closes it again. A missing date of birth is closed too, unless every active
-- club membership is marked adult. This check always applies to Net Lab writes, because
-- the rows point at video. Deleting your own session or ball does not need consent.
--
-- Not applied to production by being merged. A human applies it after a backup.
-- Safe to run more than once.

-- 1. Who may store a Net Lab clip. Boolean only: it does not return any personal data.
-- Direct calls answer only for the signed-in user, so one account cannot look up another.
CREATE OR REPLACE FUNCTION public.net_lab_may_store(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  dob date;
  years int;
  members int;
  club_junior boolean;
  club_adult boolean;
  latest text;
  guardian_ok boolean;
  verified_parent boolean;
BEGIN
  IF uid IS NULL OR uid IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;

  SELECT p.date_of_birth INTO dob FROM public.profiles p WHERE p.id = uid;

  SELECT
    count(*)::int,
    bool_or(m.is_junior IS TRUE),
    bool_and(m.is_junior IS FALSE)
  INTO members, club_junior, club_adult
  FROM public.club_members m
  WHERE m.user_id = uid AND m.is_active IS TRUE;

  club_junior := coalesce(club_junior, false);
  club_adult := members > 0 AND coalesce(club_adult, false);

  IF dob IS NULL THEN
    RETURN club_adult;
  END IF;

  years := EXTRACT(YEAR FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'))::int - EXTRACT(YEAR FROM dob)::int;
  IF EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(MONTH FROM dob)
     OR (EXTRACT(MONTH FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) = EXTRACT(MONTH FROM dob)
         AND EXTRACT(DAY FROM (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) < EXTRACT(DAY FROM dob)) THEN
    years := years - 1;
  END IF;

  IF NOT club_junior AND years >= 18 THEN
    RETURN true;
  END IF;

  SELECT c.action::text INTO latest
  FROM public.consent_records c
  JOIN public.child_profiles cp ON cp.id = c.child_id
  WHERE cp.linked_user_id = uid
    AND c.consent_type = 'general_participation'
  ORDER BY c.created_at DESC
  LIMIT 1;

  IF latest = 'withdrawn' THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.guardian_consents g
    WHERE g.user_id = uid AND g.confirmed_at IS NOT NULL
  ) INTO guardian_ok;

  SELECT EXISTS (
    SELECT 1
    FROM public.child_profiles cp
    JOIN public.parent_child_links l ON l.child_id = cp.id
    WHERE cp.linked_user_id = uid AND l.verified_at IS NOT NULL
  ) INTO verified_parent;

  RETURN coalesce(guardian_ok, false) OR coalesce(verified_parent, false);
END;
$$;

REVOKE ALL ON FUNCTION public.net_lab_may_store(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.net_lab_may_store(uuid) TO authenticated, service_role;

-- 2. Sessions. over_choice open lasts 30 minutes (ends_at). The others are 1, 3 or 5 overs.
CREATE TABLE IF NOT EXISTS public.net_lab_sessions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  over_choice text NOT NULL CHECK (over_choice IN ('1', '3', '5', 'open')),
  handedness  text NOT NULL CHECK (handedness IN ('RHB', 'LHB')),
  camera_end  text NOT NULL CHECK (camera_end IN ('bowler', 'batter')),
  started_at  timestamptz NOT NULL DEFAULT now(),
  ends_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (over_choice <> 'open' OR ends_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS net_lab_sessions_user_idx ON public.net_lab_sessions (user_id, created_at DESC);

-- 3. One row per delivery. user_id is copied from the session so the row policy does not
-- join on every check. The trigger keeps it equal to the session owner.
CREATE TABLE IF NOT EXISTS public.net_lab_balls (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      uuid NOT NULL REFERENCES public.net_lab_sessions(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ball_index      integer NOT NULL CHECK (ball_index >= 0 AND ball_index < 60),
  storage_path    text CHECK (storage_path IS NULL OR char_length(storage_path) BETWEEN 3 AND 300),
  content_type    text CHECK (content_type IS NULL OR content_type IN ('video/mp4', 'video/webm', 'video/quicktime')),
  analysis_state  text NOT NULL DEFAULT 'pending' CHECK (analysis_state IN ('pending', 'processing', 'ready', 'manual')),
  ball_speed_kph  numeric CHECK (ball_speed_kph IS NULL OR (ball_speed_kph >= 0 AND ball_speed_kph <= 250)),
  shot_speed_kph  numeric CHECK (shot_speed_kph IS NULL OR (shot_speed_kph >= 0 AND shot_speed_kph <= 250)),
  line            text CHECK (line IS NULL OR line IN ('wide_off', 'off', 'middle', 'leg', 'down_leg')),
  length          text CHECK (length IS NULL OR length IN ('yorker', 'full', 'good', 'short')),
  projected_runs  smallint CHECK (projected_runs IS NULL OR projected_runs IN (0, 1, 2, 3, 4, 6)),
  runs            smallint CHECK (runs IS NULL OR runs IN (0, 1, 2, 3, 4, 6)),
  is_wicket       boolean NOT NULL DEFAULT false,
  wagon_deg       numeric CHECK (wagon_deg IS NULL OR (wagon_deg >= -180 AND wagon_deg <= 180)),
  tracker_note    text CHECK (tracker_note IS NULL OR char_length(tracker_note) <= 240),
  uploaded_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, ball_index)
);

CREATE INDEX IF NOT EXISTS net_lab_balls_session_idx ON public.net_lab_balls (session_id, ball_index);
CREATE INDEX IF NOT EXISTS net_lab_balls_user_idx ON public.net_lab_balls (user_id);

-- 4. Consent and ownership on every write. Deletes are not guarded: removing your own
-- video does not need a parent to say yes.
CREATE OR REPLACE FUNCTION public.net_lab_guard_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'net_lab_owner' USING ERRCODE = '42501';
  END IF;
  IF NOT public.net_lab_may_store(NEW.user_id) THEN
    RAISE EXCEPTION 'net_lab_consent' USING ERRCODE = '42501';
  END IF;
  IF TG_TABLE_NAME = 'net_lab_balls' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.net_lab_sessions s
      WHERE s.id = NEW.session_id AND s.user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'net_lab_session' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.net_lab_guard_write() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.net_lab_guard_write() TO authenticated, service_role;

DROP TRIGGER IF EXISTS net_lab_sessions_guard ON public.net_lab_sessions;
CREATE TRIGGER net_lab_sessions_guard
  BEFORE INSERT OR UPDATE ON public.net_lab_sessions
  FOR EACH ROW EXECUTE FUNCTION public.net_lab_guard_write();

DROP TRIGGER IF EXISTS net_lab_balls_guard ON public.net_lab_balls;
CREATE TRIGGER net_lab_balls_guard
  BEFORE INSERT OR UPDATE ON public.net_lab_balls
  FOR EACH ROW EXECUTE FUNCTION public.net_lab_guard_write();

-- 5. Grants and row level security. anon has no access. authenticated can touch only
-- their own rows. The consent trigger still refuses an under-18 write.
ALTER TABLE public.net_lab_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.net_lab_balls ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.net_lab_sessions FROM PUBLIC, anon;
REVOKE ALL ON public.net_lab_balls FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.net_lab_sessions TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.net_lab_balls TO authenticated, service_role;

DROP POLICY IF EXISTS net_lab_sessions_select ON public.net_lab_sessions;
CREATE POLICY net_lab_sessions_select ON public.net_lab_sessions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS net_lab_sessions_insert ON public.net_lab_sessions;
CREATE POLICY net_lab_sessions_insert ON public.net_lab_sessions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.net_lab_may_store((SELECT auth.uid())));

DROP POLICY IF EXISTS net_lab_sessions_update ON public.net_lab_sessions;
CREATE POLICY net_lab_sessions_update ON public.net_lab_sessions
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.net_lab_may_store((SELECT auth.uid())));

DROP POLICY IF EXISTS net_lab_sessions_delete ON public.net_lab_sessions;
CREATE POLICY net_lab_sessions_delete ON public.net_lab_sessions
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS net_lab_balls_select ON public.net_lab_balls;
CREATE POLICY net_lab_balls_select ON public.net_lab_balls
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS net_lab_balls_insert ON public.net_lab_balls;
CREATE POLICY net_lab_balls_insert ON public.net_lab_balls
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND public.net_lab_may_store((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.net_lab_sessions s
      WHERE s.id = session_id AND s.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS net_lab_balls_update ON public.net_lab_balls;
CREATE POLICY net_lab_balls_update ON public.net_lab_balls
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND public.net_lab_may_store((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.net_lab_sessions s
      WHERE s.id = session_id AND s.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS net_lab_balls_delete ON public.net_lab_balls;
CREATE POLICY net_lab_balls_delete ON public.net_lab_balls
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

COMMENT ON TABLE public.net_lab_sessions IS
  'Private Net Lab session. Owner reads and deletes their own row. Writes also require the parent check in net_lab_may_store.';
COMMENT ON TABLE public.net_lab_balls IS
  'One Net Lab delivery. The clip path is in the private net-lab-clips bucket. Owner reads and deletes. Writes require net_lab_may_store.';

-- 6. Private bucket. 40 MiB, one delivery. Signed upload needs insert, select and update.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'net-lab-clips',
  'net-lab-clips',
  false,
  41943040,
  ARRAY['video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "net-lab-clips: read own" ON storage.objects;
CREATE POLICY "net-lab-clips: read own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'net-lab-clips'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "net-lab-clips: upload own" ON storage.objects;
CREATE POLICY "net-lab-clips: upload own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'net-lab-clips'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.net_lab_may_store((SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "net-lab-clips: update own" ON storage.objects;
CREATE POLICY "net-lab-clips: update own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'net-lab-clips'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'net-lab-clips'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.net_lab_may_store((SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "net-lab-clips: delete own" ON storage.objects;
CREATE POLICY "net-lab-clips: delete own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'net-lab-clips'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
