-- Coach verification of Academy practice plans, and coach-made plans.
--
-- A player can send their AI plan to a linked coach to verify. A coach can build an AI plan for a player or a squad
-- and approve it straight away. All writes stay on the server (service role); the only client change here is a read
-- policy so a linked coach can open a player's plan.
--
-- is_linked_coach (20261217000001) is the gate: a real coach, linked by a squad or a confirmed/completed booking, and
-- with a cleared DBS check when the player is under 18. The server calls it before every coach read, verify and
-- create-for-player.
--
-- Apply after 20261217000001. Do not apply from CI. Roll back with
-- supabase/rollbacks/20261219000001_academy_plan_verification.down.sql.
--
-- Safe to run more than once.

-- 1. Columns
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'draft';
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS requested_coach_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS coach_notes text;
ALTER TABLE public.academy_plans ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Plans made before this change were made by the player
UPDATE public.academy_plans SET created_by = user_id WHERE created_by IS NULL;

ALTER TABLE public.academy_plans DROP CONSTRAINT IF EXISTS academy_plans_verification_status_check;
ALTER TABLE public.academy_plans ADD CONSTRAINT academy_plans_verification_status_check
  CHECK (verification_status IN ('draft', 'pending_review', 'verified', 'changes_requested'));

-- A coach's note is short
ALTER TABLE public.academy_plans DROP CONSTRAINT IF EXISTS academy_plans_coach_notes_len;
ALTER TABLE public.academy_plans ADD CONSTRAINT academy_plans_coach_notes_len
  CHECK (coach_notes IS NULL OR char_length(coach_notes) <= 500);

-- 2. The coach's review queue
CREATE INDEX IF NOT EXISTS academy_plans_review_idx
  ON public.academy_plans (requested_coach_id, verification_status, created_at DESC);

-- 3. A linked coach may read a player's plans. Nothing else changes: the player still reads their own, and every
-- write comes from the server.
ALTER TABLE public.academy_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "academy_plans: linked coach read" ON public.academy_plans;
CREATE POLICY "academy_plans: linked coach read" ON public.academy_plans FOR SELECT TO authenticated
  USING (public.is_linked_coach((SELECT auth.uid()), user_id));

REVOKE INSERT, UPDATE, DELETE ON public.academy_plans FROM PUBLIC, anon, authenticated;
