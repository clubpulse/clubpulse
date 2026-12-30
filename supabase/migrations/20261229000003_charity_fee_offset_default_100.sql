-- ─────────────────────────────────────────────────────────────────────────────
-- RC2-A (OWNER REVIEW ONLY: prepared locally, NOT applied to any database).
--
-- Charity and club fee-offset conversion defaults: 100 Scores = GBP 1 (owner decision, RC2).
-- This changes ONLY the column defaults, so a settings row inserted without an explicit
-- scores_per_pound uses the standard rate. It does NOT update any existing row: every row in
-- charity_settings and club_fee_settings is kept exactly as it is, because the table cannot say
-- whether a stored value was chosen by the club or merely inherited a default or a form prefill.
-- Existing overrides, historical donations and fee-offset applications are therefore preserved.
-- A reviewed, owner-run reconciliation for rows that may be inherited defaults is in
-- docs/design-v7-clean/rc2/commercial/CHARITY_FEE_OFFSET_CONVERSION_REPORT.md (read-only queries first).
-- Rollback: docs/design-v7-clean/rc2/commercial/ROLLBACK_charity_fee_offset_default_100.sql
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.club_fee_settings ALTER COLUMN scores_per_pound SET DEFAULT 100;
ALTER TABLE public.charity_settings  ALTER COLUMN scores_per_pound SET DEFAULT 100;

COMMENT ON COLUMN public.club_fee_settings.scores_per_pound IS
  'Scores per GBP 1 of fee offset. Default 100 (standard conversion). A club may set its own value; existing values are never rewritten by a default change.';
COMMENT ON COLUMN public.charity_settings.scores_per_pound IS
  'Scores per GBP 1 donated. Default 100 (standard conversion). A club may set its own value; existing values are never rewritten by a default change.';
