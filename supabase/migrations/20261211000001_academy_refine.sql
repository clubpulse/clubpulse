-- Academy refinement: coach assignments, squads, drill feedback, skill-pathway marks,
-- a slot for a real drill clip, and pathway certificates.
-- Lesson text stays in src/lib/academy/content.ts. This file only stores people's rows.
--
-- Not applied to production by being merged. A human applies it after a backup.
-- Safe to run more than once. The app keeps working if this has not been applied yet:
-- reads treat a missing table as "nothing here yet".

-- 1. Pathway certificates. Awarded by the server through award_badge() when every step is secure.
INSERT INTO badges (slug, name, description, emoji, category, rarity) VALUES
  ('academy-path-batting',        'Batting pathway',        'A coach marked every Batting step secure',        '🏏', 'milestone', 'rare'),
  ('academy-path-bowling',        'Bowling pathway',        'A coach marked every Bowling step secure',        '🎯', 'milestone', 'rare'),
  ('academy-path-fielding',       'Fielding pathway',       'A coach marked every Fielding step secure',       '🧤', 'milestone', 'rare'),
  ('academy-path-wicketkeeping',  'Wicketkeeping pathway',  'A coach marked every Wicketkeeping step secure',  '📘', 'milestone', 'rare')
ON CONFLICT (slug) DO NOTHING;

-- 2. A coach's named squad. Members are players the coach may already work with.
CREATE TABLE IF NOT EXISTS academy_squads (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS academy_squads_coach_idx ON academy_squads (coach_id, created_at DESC);

CREATE TABLE IF NOT EXISTS academy_squad_members (
  squad_id  UUID NOT NULL REFERENCES academy_squads(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (squad_id, player_id)
);
CREATE INDEX IF NOT EXISTS academy_squad_members_player_idx ON academy_squad_members (player_id);

-- 3. Something a coach has given a player: one lesson, or a whole plan.
-- A squad assignment is stored once per player so the player can read their own row.
CREATE TABLE IF NOT EXISTS academy_assignments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  player_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  squad_id   UUID REFERENCES academy_squads(id) ON DELETE SET NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('lesson', 'plan')),
  lesson_id  TEXT,
  plan       JSONB,
  focus      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (kind = 'plan' OR lesson_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS academy_assignments_player_idx ON academy_assignments (player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS academy_assignments_coach_idx ON academy_assignments (coach_id, created_at DESC);

-- 4. One short note and one focus point on a player's drill.
CREATE TABLE IF NOT EXISTS academy_feedback (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  player_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id  TEXT NOT NULL,
  note       TEXT NOT NULL CHECK (char_length(btrim(note)) BETWEEN 2 AND 280),
  focus      TEXT NOT NULL CHECK (char_length(btrim(focus)) BETWEEN 2 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS academy_feedback_player_idx ON academy_feedback (player_id, lesson_id, created_at DESC);

-- 5. A coach's mark on one step of a pathway: learning or secure.
CREATE TABLE IF NOT EXISTS academy_skill_marks (
  player_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pathway    TEXT NOT NULL CHECK (pathway IN ('batting', 'bowling', 'fielding', 'wicketkeeping')),
  tier       TEXT NOT NULL CHECK (tier IN ('beginner', 'club', 'advanced')),
  status     TEXT NOT NULL CHECK (status IN ('learning', 'secure')),
  coach_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, pathway, tier)
);
CREATE INDEX IF NOT EXISTS academy_skill_marks_coach_idx ON academy_skill_marks (coach_id);

-- 6. A clip slot for a lesson's Try it drill.
-- Empty until a real clip is stored. No sample clips are inserted.
CREATE TABLE IF NOT EXISTS academy_drill_clips (
  lesson_id     TEXT PRIMARY KEY,
  storage_path  TEXT,
  title         TEXT,
  uploaded_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (storage_path IS NULL OR char_length(storage_path) BETWEEN 3 AND 300)
);

-- Private bucket for those clips. Uploads go through the server later; there is no public read.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('academy-clips', 'academy-clips', false, 20971520, ARRAY['video/webm', 'video/mp4'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 7. Row level security. The server writes with the service role after it has checked the coach
-- and the parent. Signed-in users can read their own rows. Nobody else can read them through the API.
ALTER TABLE academy_squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_squad_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_skill_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_drill_clips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "academy_squads: own read" ON academy_squads;
CREATE POLICY "academy_squads: own read" ON academy_squads
  FOR SELECT TO authenticated USING (coach_id = auth.uid());

DROP POLICY IF EXISTS "academy_squad_members: coach read" ON academy_squad_members;
CREATE POLICY "academy_squad_members: coach read" ON academy_squad_members
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM academy_squads s WHERE s.id = squad_id AND s.coach_id = auth.uid())
  );

DROP POLICY IF EXISTS "academy_assignments: own read" ON academy_assignments;
CREATE POLICY "academy_assignments: own read" ON academy_assignments
  FOR SELECT TO authenticated USING (player_id = auth.uid() OR coach_id = auth.uid());

DROP POLICY IF EXISTS "academy_feedback: own read" ON academy_feedback;
CREATE POLICY "academy_feedback: own read" ON academy_feedback
  FOR SELECT TO authenticated USING (player_id = auth.uid() OR coach_id = auth.uid());

DROP POLICY IF EXISTS "academy_skill_marks: own read" ON academy_skill_marks;
CREATE POLICY "academy_skill_marks: own read" ON academy_skill_marks
  FOR SELECT TO authenticated USING (player_id = auth.uid() OR coach_id = auth.uid());

-- Clips are teaching material for a lesson, with no personal data in the row. The file itself
-- stays in a private bucket and is opened with a short-lived signed URL.
DROP POLICY IF EXISTS "academy_drill_clips: read" ON academy_drill_clips;
CREATE POLICY "academy_drill_clips: read" ON academy_drill_clips
  FOR SELECT TO authenticated USING (true);
