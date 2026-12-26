-- The XI Scores rules (locked 27 December 2026).
--
-- DO NOT APPLY TO PRODUCTION until Ishwar approves and a backup is taken. Nothing breaks without it: every XI award
-- call fails open (the error is logged and the action that earned it carries on).
--
-- Registers seven xi_* sources in scores_rules and one function, award_xi_scores(). Same shape as award_launch_scores:
-- no weekly cap (counts_to_cap = FALSE), no club needed, once per (player, source, reference). No new tables, so no new
-- RLS. Age and role rules (under-18 lock, adults-only prize contests, Club Admin-only accounts earn nothing) are
-- enforced by the callers in src/lib/xi/scores.ts, which refuse before reaching this function.
--
-- References:  xi_match_sync   xi_match:<match_id>:<user_id>
--              xi_match_pom    xi_match:<match_id>:<user_id>:pom
--              xi_account_linked  xi_link  (once)
--              xi_contest_*    the XI event_id
--
-- Rollback (nothing else depends on these):
--   DROP FUNCTION IF EXISTS award_xi_scores(UUID, TEXT, TEXT, UUID);
--   DELETE FROM scores_rules WHERE source LIKE 'xi\_%';
--   (earned ledger rows and wallet balances are kept)

INSERT INTO scores_rules (source, label, description, category, default_amount, counts_to_cap, sort_order) VALUES
  ('xi_account_linked',  'The XI account linked',      'Once, when you first open The XI from SHIFTUP.',   'app',  5, FALSE, 130),
  ('xi_contest_entered', 'Entered a contest on The XI', 'Once for each contest.',                          'app',  2, FALSE, 131),
  ('xi_contest_top_25',  'Top 25% in a contest',        'Once for each contest.',                          'app',  4, FALSE, 132),
  ('xi_contest_top_3',   'Top 3 in a contest',          'Once for each contest.',                          'app',  8, FALSE, 133),
  ('xi_contest_winner',  'Won a contest on The XI',     'Once for each contest.',                          'app', 12, FALSE, 134),
  ('xi_match_sync',      'Match sent to The XI',        'Once for each match you played.',                 'app',  3, FALSE, 135),
  ('xi_match_pom',       'Player of the match',         'Bonus on top of the match, once for each match.', 'app',  5, FALSE, 136)
ON CONFLICT (source) DO NOTHING;

CREATE OR REPLACE FUNCTION award_xi_scores(
  p_user_id   UUID,
  p_source    TEXT,
  p_reference TEXT,
  p_club_id   UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_amount INTEGER;
BEGIN
  IF p_source NOT LIKE 'xi\_%' OR p_reference IS NULL OR length(p_reference) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  SELECT default_amount INTO v_amount FROM scores_rules WHERE source = p_source;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  -- A given club id must be a real active membership; no club is fine (independent player)
  IF p_club_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM club_members WHERE club_id = p_club_id AND user_id = p_user_id AND is_active
  ) THEN
    p_club_id := NULL;
  END IF;

  -- Lock the wallet row so two awards for one person queue up, then refuse a repeat
  INSERT INTO creds_wallet (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  PERFORM 1 FROM creds_wallet WHERE user_id = p_user_id FOR UPDATE;

  IF EXISTS (SELECT 1 FROM scores_ledger WHERE user_id = p_user_id AND source = p_source AND reference = p_reference) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_awarded');
  END IF;

  PERFORM set_config('clubpulse.skip_ledger', '1', TRUE);
  UPDATE creds_wallet
  SET reward_balance = reward_balance + v_amount, lifetime_earned = lifetime_earned + v_amount, updated_at = NOW()
  WHERE user_id = p_user_id;
  PERFORM set_config('clubpulse.skip_ledger', '', TRUE);

  INSERT INTO scores_ledger (user_id, club_id, source, amount, reference) VALUES (p_user_id, p_club_id, p_source, v_amount, p_reference);
  RETURN jsonb_build_object('ok', true, 'amount', v_amount);
END;
$$;

REVOKE ALL ON FUNCTION award_xi_scores(UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION award_xi_scores(UUID, TEXT, TEXT, UUID) TO service_role;
