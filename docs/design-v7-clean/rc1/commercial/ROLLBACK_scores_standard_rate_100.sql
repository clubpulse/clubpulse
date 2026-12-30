-- ROLLBACK for 20261229000001_scores_standard_rate_100.sql. OWNER REVIEW ONLY: never run automatically.
-- Restores the two functions to the 20261111000001 (500 Scores = £1) definitions. The request table is KEPT by default
-- because it is an audit record; drop it only after the owner has exported it (statement at the end, commented out).
-- No balance, ledger or queued cash-out is touched by the forward migration, so none is touched here.
BEGIN;
-- Re-apply the function bodies from supabase/migrations/20261111000001_scores_rate.sql sections 2 and 3 exactly:
--   process_scores_payment  with SCORES_TO_PENCE CONSTANT NUMERIC := 0.2
--   request_scores_cashout  with CASHOUT_RATE    CONSTANT NUMERIC := 0.0016 (and no INSERT into scores_cashout_requests)
-- (psql -f of that file's sections 2-3 is the intended mechanism; the charity/fee-offset statements in section 1 of that
-- file must NOT be re-run, they are unaffected by the forward migration.)
COMMIT;
-- Optional, after exporting rows for the audit trail:
-- DROP TABLE public.scores_cashout_requests;
