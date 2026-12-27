-- Live Awin Offers: hide the eleven unapproved static catalogue brands, and record each member unlock
-- once per (person, Awin promotion). Additive and idempotent. Safe to run twice.
--
-- Rollback:
--   DROP FUNCTION IF EXISTS unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB);
--   DROP INDEX IF EXISTS reward_redemptions_awin_promo_key;
--   ALTER TABLE reward_redemptions DROP COLUMN IF EXISTS awin_promotion_id;
--   (voucher codes already stored on redemptions are kept)

-- 1. Hide the seeded Awin brands. Live joined promotions replace them in the Offers tab.
UPDATE rewards_catalogue
SET is_active = FALSE
WHERE channel = 'awin'
  AND COALESCE(slug, '') NOT LIKE 'awin-promo-%';

-- 2. One unlock row per member and live promotion. reward_id stays set when a catalogue row exists.
ALTER TABLE reward_redemptions
  ADD COLUMN IF NOT EXISTS awin_promotion_id BIGINT;

CREATE UNIQUE INDEX IF NOT EXISTS reward_redemptions_awin_promo_key
  ON reward_redemptions (user_id, awin_promotion_id)
  WHERE awin_promotion_id IS NOT NULL AND status IN ('pending', 'fulfilled');

-- 3. Atomic unlock: 20 Scores, once per (person, promotion). A repeat returns the first row and spends nothing.
CREATE OR REPLACE FUNCTION unlock_awin_promotion_atomic(
  p_user_id UUID,
  p_promotion_id BIGINT,
  p_idempotency_key TEXT DEFAULT NULL,
  p_fulfilment JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cost          INTEGER := 20;
  v_flexi         INTEGER;
  v_reward_bal    INTEGER;
  v_from_flexi    INTEGER;
  v_from_reward   INTEGER;
  v_redemption_id UUID;
  v_existing      reward_redemptions%ROWTYPE;
  v_reward_id     UUID;
BEGIN
  IF p_user_id IS NULL OR p_promotion_id IS NULL OR p_promotion_id <= 0 THEN
    RAISE EXCEPTION 'p_user_id and p_promotion_id are required';
  END IF;

  INSERT INTO creds_wallet (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id FOR UPDATE;

  SELECT * INTO v_existing
  FROM reward_redemptions
  WHERE user_id = p_user_id
    AND awin_promotion_id = p_promotion_id
    AND status IN ('pending', 'fulfilled')
  ORDER BY redeemed_at ASC
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
      'creds_spent', v_existing.creds_spent, 'balance', v_flexi + v_reward_bal,
      'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
      'fulfilment_data', v_existing.fulfilment_data
    );
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
        'creds_spent', v_existing.creds_spent, 'balance', v_flexi + v_reward_bal,
        'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
        'fulfilment_data', v_existing.fulfilment_data
      );
    END IF;
  END IF;

  IF (v_flexi + v_reward_bal) < v_cost THEN
    RETURN jsonb_build_object('ok', false, 'error', 'insufficient_creds', 'balance', v_flexi + v_reward_bal, 'cost', v_cost);
  END IF;

  v_from_flexi  := LEAST(v_flexi, v_cost);
  v_from_reward := v_cost - v_from_flexi;

  UPDATE creds_wallet
  SET flexi_balance = flexi_balance - v_from_flexi, reward_balance = reward_balance - v_from_reward, updated_at = NOW()
  WHERE user_id = p_user_id;

  SELECT id INTO v_reward_id FROM rewards_catalogue WHERE slug = ('awin-promo-' || p_promotion_id::TEXT) LIMIT 1;
  IF v_reward_id IS NULL THEN
    INSERT INTO rewards_catalogue (slug, channel, title, description, creds_cost, category, awin_merchant_id, deep_link, is_active)
    VALUES (
      'awin-promo-' || p_promotion_id::TEXT,
      'awin',
      COALESCE(p_fulfilment->>'advertiser_name', 'Partner offer'),
      COALESCE(p_fulfilment->>'title', 'Partner offer'),
      v_cost,
      'offer',
      COALESCE(p_fulfilment->>'advertiser_id', ''),
      COALESCE(p_fulfilment->>'url', ''),
      TRUE
    )
    RETURNING id INTO v_reward_id;
  END IF;

  INSERT INTO reward_redemptions (user_id, reward_id, creds_spent, status, fulfilment_data, idempotency_key, awin_promotion_id, voucher_token)
  VALUES (
    p_user_id, v_reward_id, v_cost, 'fulfilled',
    COALESCE(p_fulfilment, '{}'::JSONB) || jsonb_build_object('from_flexi', v_from_flexi, 'from_reward', v_from_reward, 'channel', 'awin', 'awin_promotion_id', p_promotion_id),
    p_idempotency_key, p_promotion_id, NULLIF(p_fulfilment->>'voucher_code', '')
  )
  RETURNING id INTO v_redemption_id;

  RETURN jsonb_build_object(
    'ok', true, 'redemption_id', v_redemption_id, 'creds_spent', v_cost,
    'balance', (v_flexi + v_reward_bal) - v_cost
  );
EXCEPTION
  WHEN unique_violation THEN
    SELECT * INTO v_existing
    FROM reward_redemptions
    WHERE user_id = p_user_id AND awin_promotion_id = p_promotion_id AND status IN ('pending', 'fulfilled')
    ORDER BY redeemed_at ASC LIMIT 1;
    SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id;
    RETURN jsonb_build_object(
      'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
      'creds_spent', v_existing.creds_spent, 'balance', COALESCE(v_flexi, 0) + COALESCE(v_reward_bal, 0),
      'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
      'fulfilment_data', v_existing.fulfilment_data
    );
END;
$$;

REVOKE ALL ON FUNCTION unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB) TO service_role;
