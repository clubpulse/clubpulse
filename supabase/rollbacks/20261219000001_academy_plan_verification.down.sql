-- Rolls back 20261219000001_academy_plan_verification.sql. Coach notes and verification state are lost.
DROP POLICY IF EXISTS "academy_plans: linked coach read" ON public.academy_plans;
DROP INDEX IF EXISTS public.academy_plans_review_idx;
ALTER TABLE public.academy_plans DROP CONSTRAINT IF EXISTS academy_plans_coach_notes_len;
ALTER TABLE public.academy_plans DROP CONSTRAINT IF EXISTS academy_plans_verification_status_check;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS updated_at;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS coach_notes;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS verified_at;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS verified_by;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS requested_coach_id;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS verification_status;
ALTER TABLE public.academy_plans DROP COLUMN IF EXISTS created_by;
