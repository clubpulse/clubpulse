-- Review only. Restores the column defaults set by 20261111000001 (500). No row was changed by the forward migration, so no row needs restoring.
ALTER TABLE public.club_fee_settings ALTER COLUMN scores_per_pound SET DEFAULT 500;
ALTER TABLE public.charity_settings  ALTER COLUMN scores_per_pound SET DEFAULT 500;
