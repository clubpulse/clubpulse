-- Launch Scores rules (locked 1 December 2026).
--
-- DO NOT APPLY TO PRODUCTION until Ishwar approves and a backup is taken. Nothing reads this until the server flag
-- LAUNCH_SCORES_ENABLED=true is set, so the order is: back up, apply, then set the flag.
--
-- Adds ten rules and one function, award_launch_scores(). Each action pays once a day (the reference is the day, or
-- the friend for a referral), there is no weekly cap (counts_to_cap = FALSE), and no club is needed, so independent
-- players earn too (scores_ledger.club_id is already nullable). No new tables, so no new RLS. Idempotent.
--
-- Rollback (nothing else depends on these):
--   DROP FUNCTION IF EXISTS award_launch_scores(UUID, TEXT, TEXT, UUID);
--   DELETE FROM scores_rules WHERE source LIKE 'launch\_%';
--   (earned ledger rows and wallet balances are kept)

INSERT INTO scores_rules (source, label, description, category, default_amount, counts_to_cap, sort_order) VALUES
  ('launch_checkin',      'Daily check-in',                 'Once a day.',                                                   'app',  5, FALSE, 110),
  ('launch_lesson',       'Daily lesson',                   'Once a day.',                                                   'app', 10, FALSE, 111),
  ('launch_drill',        'Daily training drill',           'Once a day.',                                                   'app', 15, FALSE, 112),
  ('launch_clip',         'Upload a clip',                  'Once a day. You then get one fix and a drill.',                 'app', 20, FALSE, 113),
  ('launch_improvement',  'Clip shows improvement',         'Once a day.',                                                   'app', 40, FALSE, 114),
  ('launch_signoff',      'Coach signs off',                'Once a day.',                                                   'app', 25, FALSE, 115),
  ('launch_feed_post',    'Post on the Feed (18+)',         'Once a day. Adults only.',                                      'app',  5, FALSE, 116),
  ('launch_share_parent', 'Share with a parent (under 18)', 'Once a day. Not a public post.',                                'app',  5, FALSE, 117),
  ('launch_referral',     'Friend active for 7 days',       'Once for each friend.',                                         'app', 50, FALSE, 118),
  ('launch_streak',       '7-day streak',                   'Bonus on every seventh day in a row.',                          'app', 25, FALSE, 119)
ON CONFLICT (source) DO UPDATE
  SET label = EXCLUDED.label, description = EXCLUDED.description, default_amount = EXCLUDED.default_amount,
      counts_to_cap = FALSE, sort_order = EXCLUDED.sort_order;

CREATE OR REPLACE FUNCTION award_launch_scores(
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
  v_dob    DATE;
  v_adult  BOOLEAN;
BEGIN
  IF p_source NOT LIKE 'launch\_%' OR p_reference IS NULL OR length(p_reference) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  SELECT default_amount INTO v_amount FROM scores_rules WHERE source = p_source;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  -- Age: the Feed is for adults, sharing with a parent is for juniors. An unknown age is neither (fails closed).
  SELECT date_of_birth INTO v_dob FROM profiles WHERE id = p_user_id;
  v_adult := v_dob IS NOT NULL AND v_dob <= (CURRENT_DATE - INTERVAL '18 years')::DATE;
  IF (p_source = 'launch_feed_post' AND NOT v_adult)
     OR (p_source = 'launch_share_parent' AND (v_dob IS NULL OR v_adult)) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_for_your_age');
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

REVOKE ALL ON FUNCTION award_launch_scores(UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION award_launch_scores(UUID, TEXT, TEXT, UUID) TO service_role;
