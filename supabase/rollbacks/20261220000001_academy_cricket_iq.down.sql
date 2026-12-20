-- Rolls back 20261220000001_academy_cricket_iq.sql. Cricket IQ progress and coach assignments are lost.
DROP TABLE IF EXISTS public.academy_iq_assignments;
DROP TABLE IF EXISTS public.academy_iq_progress;
