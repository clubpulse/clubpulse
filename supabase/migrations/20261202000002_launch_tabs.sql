-- Launch tab designs: Ask my coach (chat a parent can read), Net Challenges.
-- Written only; not applied by the build. Server-only tables: every read and write goes through the API.

CREATE TABLE IF NOT EXISTS public.coach_chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (sender_id IN (coach_id, student_id))
);
CREATE INDEX IF NOT EXISTS coach_chat_pair_idx ON public.coach_chat_messages (coach_id, student_id, created_at);

CREATE TABLE IF NOT EXISTS public.net_challenges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  detail      TEXT,
  unit        TEXT NOT NULL DEFAULT 'points',
  starts_on   DATE NOT NULL,
  ends_on     DATE NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_on >= starts_on)
);

CREATE TABLE IF NOT EXISTS public.net_challenge_entries (
  challenge_id UUID NOT NULL REFERENCES public.net_challenges(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score        INTEGER NOT NULL CHECK (score BETWEEN 0 AND 1000),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (challenge_id, user_id)
);

ALTER TABLE public.coach_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.net_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.net_challenge_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.coach_chat_messages, public.net_challenges, public.net_challenge_entries FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.coach_chat_messages, public.net_challenges, public.net_challenge_entries TO service_role;
