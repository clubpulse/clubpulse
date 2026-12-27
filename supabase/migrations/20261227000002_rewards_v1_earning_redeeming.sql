-- Rewards V1: role-based earning and three redemption channels (27 December 2026).
--
-- DO NOT APPLY TO PRODUCTION until Ishwar approves and a backup is taken. Additive and idempotent: safe to run twice.
-- Nothing breaks if it waits: every V1 award reports "not ready" and the older award path keeps running, and the
-- Rewards screens fall back to a calm "launching soon" state when the catalogue rows are missing.
--
-- 1. scores_rules: nineteen V1 rules, no cap (counts_to_cap = FALSE). Repeatable actions 2 to 6, milestones 15 to 30.
--    The seven xi_* rules from 20261227000001 are not touched.
-- 2. award_v1_scores(): once per (person, source, reference), no club needed. Role and Club Admin rules are enforced
--    by the server before this is called (src/lib/scores/v1.ts).
-- 3. rewards_catalogue: channel, slug and gift value columns; every older row is hidden (is_active = FALSE, nothing is
--    deleted); eleven Awin offers (20 to 50 Scores) and three Tremendous gift cards (500 = 5 pounds, 950 = 10, 2,200 = 25).
-- 4. redeem_reward_atomic() and refund_reward_redemption(): atomic spend with an idempotency key, and a refund that puts
--    the Scores back if the gift card order fails. Service role only.
--
-- Rollback:
--   DROP FUNCTION IF EXISTS award_v1_scores(UUID, TEXT, TEXT, UUID);
--   DROP FUNCTION IF EXISTS redeem_reward_atomic(UUID, UUID, TEXT);
--   DROP FUNCTION IF EXISTS refund_reward_redemption(UUID, TEXT);
--   DELETE FROM scores_rules WHERE source LIKE 'v1\_%';
--   UPDATE rewards_catalogue SET is_active = FALSE WHERE channel IN ('awin', 'tremendous');
--   (earned ledger rows, wallet balances and redemptions are kept)

-- 1. Rules ────────────────────────────────────────────────────────────────────
INSERT INTO scores_rules (source, label, description, category, default_amount, counts_to_cap, sort_order) VALUES
  ('v1_checkin',             'Daily wellness check-in',           'Once a day.',                              'app',  2, FALSE, 200),
  ('v1_availability',        'Availability confirmed',            'Once for each match or session.',          'app',  2, FALSE, 201),
  ('v1_clip',                'Clip uploaded and analysed',        'Once for each clip.',                      'app',  4, FALSE, 202),
  ('v1_lesson',              'Academy lesson or quiz completed',  'Once for each lesson.',                    'app',  3, FALSE, 203),
  ('v1_feed_post',           'Community post',                    'Once for each post that goes live.',       'app',  2, FALSE, 204),
  ('v1_match_logged',        'Match played and scorecard logged', 'Once for each match.',                     'app',  5, FALSE, 205),
  ('v1_streak_7',            '7-day activity streak',             'Every seventh day in a row.',              'app', 15, FALSE, 206),
  ('v1_streak_30',           '30-day activity streak',            'Every thirtieth day in a row.',            'app', 30, FALSE, 207),
  ('v1_coach_session',       'Session logged',                    'Once for each session.',                   'app',  4, FALSE, 210),
  ('v1_coach_feedback',      'Player feedback completed',         'Once for each review.',                    'app',  4, FALSE, 211),
  ('v1_coach_squad',         'Team sheet published',              'Once for each fixture.',                   'app',  3, FALSE, 212),
  ('v1_coach_drill',         'Drill shared',                      'Once for each drill.',                     'app',  3, FALSE, 213),
  ('v1_coach_10_sessions',   '10 sessions coached',               'Every tenth session.',                     'app', 20, FALSE, 214),
  ('v1_parent_availability', 'Child availability confirmed',      'Once for each match or session.',          'app',  2, FALSE, 220),
  ('v1_parent_checkin',      'Fixture check-in',                  'Once for each fixture.',                   'app',  2, FALSE, 221),
  ('v1_parent_transport',    'Matchday support confirmed',        'Once for each fixture.',                   'app',  3, FALSE, 222),
  ('v1_parent_10_fixtures',  '10 fixtures supported',             'Every tenth fixture.',                     'app', 15, FALSE, 223),
  ('v1_volunteer_shift',     'Volunteer shift confirmed',         'Once for each shift.',                     'app',  6, FALSE, 230),
  ('v1_volunteer_5_shifts',  '5 volunteer shifts',                'Every fifth shift.',                       'app', 25, FALSE, 231)
ON CONFLICT (source) DO UPDATE
  SET label = EXCLUDED.label, description = EXCLUDED.description, default_amount = EXCLUDED.default_amount,
      counts_to_cap = FALSE, sort_order = EXCLUDED.sort_order;

-- 2. Award function ───────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION award_v1_scores(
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
  IF p_source NOT LIKE 'v1\_%' OR p_reference IS NULL OR length(p_reference) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  SELECT default_amount INTO v_amount FROM scores_rules WHERE source = p_source;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_source');
  END IF;

  -- A club id must be a real active membership; no club is fine (independent person)
  IF p_club_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM club_members WHERE club_id = p_club_id AND user_id = p_user_id AND is_active
  ) THEN
    p_club_id := NULL;
  END IF;

  -- Lock the wallet row so two awards for one person queue up, then refuse a repeat of the same event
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

REVOKE ALL ON FUNCTION award_v1_scores(UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION award_v1_scores(UUID, TEXT, TEXT, UUID) TO service_role;

-- 3. Catalogue ────────────────────────────────────────────────────────────────
ALTER TABLE rewards_catalogue
  ADD COLUMN IF NOT EXISTS channel        TEXT,
  ADD COLUMN IF NOT EXISTS slug           TEXT,
  ADD COLUMN IF NOT EXISTS gift_value_gbp NUMERIC(8,2);
CREATE UNIQUE INDEX IF NOT EXISTS rewards_catalogue_slug_key ON rewards_catalogue(slug);

ALTER TABLE reward_redemptions
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS order_id        TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS reward_redemptions_idem_key ON reward_redemptions(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

-- Hide every older row (placeholders, sample kit, older gift cards, merchandise). Nothing is deleted.
UPDATE rewards_catalogue SET is_active = FALSE WHERE is_active AND COALESCE(channel, '') NOT IN ('awin', 'tremendous');

INSERT INTO rewards_catalogue (slug, channel, title, description, creds_cost, category, awin_merchant_id, deep_link, is_active) VALUES
  ('awin-jd-sports',    'awin', 'JD Sports',    'Footwear and training apparel.',      30, 'offer', '2435',  'https://www.jdsports.co.uk',                 TRUE),
  ('awin-castore',      'awin', 'Castore',      'Premium cricket and training kit.',   50, 'offer', '11491', 'https://castore.com/collections/cricket',   TRUE),
  ('awin-nike',         'awin', 'Nike',         'Trainers and sportswear.',            40, 'offer', '6461',  'https://www.nike.com/gb',                    TRUE),
  ('awin-decathlon',    'awin', 'Decathlon',    'Sports equipment for every sport.',   30, 'offer', '6556',  'https://www.decathlon.co.uk',                TRUE),
  ('awin-gray-nicolls', 'awin', 'Gray-Nicolls', 'Cricket bats and kit.',               50, 'offer', '15311', 'https://www.gray-nicolls.co.uk',             TRUE),
  ('awin-sainsburys',   'awin', 'Sainsburys',   'Groceries and match-day food.',       20, 'offer', '10498', 'https://www.sainsburys.co.uk',               TRUE),
  ('awin-myprotein',    'awin', 'Myprotein',    'Nutrition and supplements.',          30, 'offer', '9498',  'https://www.myprotein.com',                  TRUE),
  ('awin-currys',       'awin', 'Currys',       'Electronics and tech.',               30, 'offer', '3776',  'https://www.currys.co.uk',                   TRUE),
  ('awin-amazon-uk',    'awin', 'Amazon UK',    'Millions of products.',               20, 'offer', '5575',  'https://www.amazon.co.uk',                   TRUE),
  ('awin-asos',         'awin', 'ASOS',         'Fashion and casual wear.',            30, 'offer', '14487', 'https://www.asos.com',                       TRUE),
  ('awin-ebay-uk',      'awin', 'eBay UK',      'New and used, for every budget.',     20, 'offer', '3022',  'https://www.ebay.co.uk',                     TRUE)
ON CONFLICT (slug) DO UPDATE
  SET channel = EXCLUDED.channel, title = EXCLUDED.title, description = EXCLUDED.description, creds_cost = EXCLUDED.creds_cost,
      category = EXCLUDED.category, awin_merchant_id = EXCLUDED.awin_merchant_id, deep_link = EXCLUDED.deep_link, is_active = TRUE;

INSERT INTO rewards_catalogue (slug, channel, title, description, creds_cost, category, gift_value_gbp, is_active) VALUES
  ('gift-5',  'tremendous', '5 pound e-gift card',  'UK e-gift card: Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. Sent to your email.',  500, 'gift_card',  5.00, TRUE),
  ('gift-10', 'tremendous', '10 pound e-gift card', 'UK e-gift card: Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. Sent to your email.',  950, 'gift_card', 10.00, TRUE),
  ('gift-25', 'tremendous', '25 pound e-gift card', 'UK e-gift card: Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. Sent to your email.', 2200, 'gift_card', 25.00, TRUE)
ON CONFLICT (slug) DO UPDATE
  SET channel = EXCLUDED.channel, title = EXCLUDED.title, description = EXCLUDED.description, creds_cost = EXCLUDED.creds_cost,
      category = EXCLUDED.category, gift_value_gbp = EXCLUDED.gift_value_gbp, is_active = TRUE;

-- 4. Atomic redeem and refund ─────────────────────────────────────────────────
-- Same rules as redeem_reward (lock reward and wallet, check stock and balance, spend flexi first, then earned), plus an
-- idempotency key: the same key for the same person returns the first redemption and spends nothing.
-- Returns { ok, redemption_id, creds_spent, balance, repeat? } or { ok: false, error: not_found | out_of_stock | insufficient_creds }.
CREATE OR REPLACE FUNCTION redeem_reward_atomic(p_user_id UUID, p_reward_id UUID, p_idempotency_key TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reward        rewards_catalogue%ROWTYPE;
  v_flexi         INTEGER;
  v_reward_bal    INTEGER;
  v_from_flexi    INTEGER;
  v_from_reward   INTEGER;
  v_redemption_id UUID;
  v_existing      reward_redemptions%ROWTYPE;
BEGIN
  IF p_user_id IS NULL OR p_reward_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id and p_reward_id are required';
  END IF;

  -- Lock the wallet first so two taps from one person queue up
  INSERT INTO creds_wallet (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id FOR UPDATE;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object('ok', true, 'repeat', true, 'redemption_id', v_existing.id, 'creds_spent', v_existing.creds_spent,
                                'balance', v_flexi + v_reward_bal, 'status', v_existing.status);
    END IF;
  END IF;

  SELECT * INTO v_reward FROM rewards_catalogue WHERE id = p_reward_id FOR UPDATE;
  IF NOT FOUND OR NOT v_reward.is_active THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;
  IF v_reward.stock_count IS NOT NULL AND v_reward.stock_count <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'out_of_stock');
  END IF;
  IF (v_flexi + v_reward_bal) < v_reward.creds_cost THEN
    RETURN jsonb_build_object('ok', false, 'error', 'insufficient_creds', 'balance', v_flexi + v_reward_bal, 'cost', v_reward.creds_cost);
  END IF;

  v_from_flexi  := LEAST(v_flexi, v_reward.creds_cost);
  v_from_reward := v_reward.creds_cost - v_from_flexi;

  UPDATE creds_wallet
  SET flexi_balance = flexi_balance - v_from_flexi, reward_balance = reward_balance - v_from_reward, updated_at = NOW()
  WHERE user_id = p_user_id;

  IF v_reward.stock_count IS NOT NULL THEN
    UPDATE rewards_catalogue SET stock_count = stock_count - 1 WHERE id = p_reward_id;
  END IF;

  INSERT INTO reward_redemptions (user_id, reward_id, creds_spent, status, fulfilment_data, idempotency_key)
  VALUES (p_user_id, p_reward_id, v_reward.creds_cost, 'pending',
          jsonb_build_object('from_flexi', v_from_flexi, 'from_reward', v_from_reward, 'channel', v_reward.channel),
          p_idempotency_key)
  RETURNING id INTO v_redemption_id;

  RETURN jsonb_build_object('ok', true, 'redemption_id', v_redemption_id, 'creds_spent', v_reward.creds_cost,
                            'balance', (v_flexi + v_reward_bal) - v_reward.creds_cost);
END;
$$;

-- Puts the Scores of a redemption back, once. Only a redemption that is still pending can be refunded (a fulfilled gift
-- card cannot). Lifetime earned is not touched and no ledger row is written: it is the same Scores coming home.
CREATE OR REPLACE FUNCTION refund_reward_redemption(p_redemption_id UUID, p_reason TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row         reward_redemptions%ROWTYPE;
  v_from_flexi  INTEGER;
  v_from_reward INTEGER;
  v_balance     INTEGER;
BEGIN
  SELECT * INTO v_row FROM reward_redemptions WHERE id = p_redemption_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;
  IF v_row.status = 'refunded' THEN
    RETURN jsonb_build_object('ok', true, 'already_refunded', true);
  END IF;
  IF v_row.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_refundable');
  END IF;

  v_from_flexi  := COALESCE((v_row.fulfilment_data->>'from_flexi')::INTEGER, 0);
  v_from_reward := COALESCE((v_row.fulfilment_data->>'from_reward')::INTEGER, v_row.creds_spent - v_from_flexi);

  PERFORM 1 FROM creds_wallet WHERE user_id = v_row.user_id FOR UPDATE;
  PERFORM set_config('clubpulse.skip_ledger', '1', TRUE);
  UPDATE creds_wallet
  SET flexi_balance = flexi_balance + v_from_flexi, reward_balance = reward_balance + v_from_reward, updated_at = NOW()
  WHERE user_id = v_row.user_id
  RETURNING flexi_balance + reward_balance INTO v_balance;
  PERFORM set_config('clubpulse.skip_ledger', '', TRUE);

  UPDATE rewards_catalogue SET stock_count = stock_count + 1 WHERE id = v_row.reward_id AND stock_count IS NOT NULL;
  UPDATE reward_redemptions SET status = 'refunded', notes = COALESCE(p_reason, notes) WHERE id = p_redemption_id;

  RETURN jsonb_build_object('ok', true, 'refunded', v_row.creds_spent, 'balance', v_balance);
END;
$$;

REVOKE ALL ON FUNCTION redeem_reward_atomic(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION redeem_reward_atomic(UUID, UUID, TEXT) TO service_role;
REVOKE ALL ON FUNCTION refund_reward_redemption(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION refund_reward_redemption(UUID, TEXT) TO service_role;
