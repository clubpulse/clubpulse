-- An idempotency key may only replay the redemption it originally created.
-- Reusing a key for a different live offer, gift card, or catalogue reward is a conflict:
-- no second spend, and the caller must not treat the earlier row as this item.
--
-- Additive CREATE OR REPLACE of the two spend functions. Safe to run twice.
-- Do not apply to production or staging until approved.
--
-- Rollback: restore unlock_awin_promotion_atomic from 20261227000005 and
-- redeem_reward_atomic from 20261227000002.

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

  INSERT INTO creds_wallet (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id FOR UPDATE;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN
      IF v_existing.reward_id IS DISTINCT FROM p_reward_id THEN
        RETURN jsonb_build_object('ok', false, 'error', 'idempotency_conflict');
      END IF;
      RETURN jsonb_build_object('ok', true, 'repeat', true, 'redemption_id', v_existing.id, 'creds_spent', v_existing.creds_spent,
                                'balance', v_flexi + v_reward_bal, 'status', v_existing.status, 'reward_id', v_existing.reward_id);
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
EXCEPTION
  WHEN unique_violation THEN
    SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id;
    IF p_idempotency_key IS NOT NULL THEN
      SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
      IF FOUND THEN
        IF v_existing.reward_id IS DISTINCT FROM p_reward_id THEN
          RETURN jsonb_build_object('ok', false, 'error', 'idempotency_conflict');
        END IF;
        RETURN jsonb_build_object('ok', true, 'repeat', true, 'redemption_id', v_existing.id, 'creds_spent', v_existing.creds_spent,
                                  'balance', COALESCE(v_flexi, 0) + COALESCE(v_reward_bal, 0), 'status', v_existing.status,
                                  'reward_id', v_existing.reward_id);
      END IF;
    END IF;
    RAISE;
END;
$$;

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
  v_same          BOOLEAN;
  v_found_promo   BOOLEAN;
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
      'fulfilment_data', v_existing.fulfilment_data, 'reward_id', v_existing.reward_id,
      'awin_promotion_id', v_existing.awin_promotion_id
    );
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN
      v_same := (
        v_existing.awin_promotion_id IS NOT DISTINCT FROM p_promotion_id
        OR COALESCE(v_existing.fulfilment_data->>'awin_promotion_id', '') = p_promotion_id::TEXT
        OR EXISTS (
          SELECT 1 FROM rewards_catalogue c
          WHERE c.id = v_existing.reward_id
            AND c.slug = ('awin-promo-' || p_promotion_id::TEXT)
        )
      );
      IF NOT v_same THEN
        RETURN jsonb_build_object('ok', false, 'error', 'idempotency_conflict');
      END IF;
      RETURN jsonb_build_object(
        'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
        'creds_spent', v_existing.creds_spent, 'balance', v_flexi + v_reward_bal,
        'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
        'fulfilment_data', v_existing.fulfilment_data, 'reward_id', v_existing.reward_id,
        'awin_promotion_id', v_existing.awin_promotion_id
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
    v_found_promo := FOUND;
    SELECT flexi_balance, reward_balance INTO v_flexi, v_reward_bal FROM creds_wallet WHERE user_id = p_user_id;
    IF v_found_promo THEN
      RETURN jsonb_build_object(
        'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
        'creds_spent', v_existing.creds_spent, 'balance', COALESCE(v_flexi, 0) + COALESCE(v_reward_bal, 0),
        'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
        'fulfilment_data', v_existing.fulfilment_data, 'reward_id', v_existing.reward_id,
        'awin_promotion_id', v_existing.awin_promotion_id
      );
    END IF;
    IF p_idempotency_key IS NOT NULL THEN
      SELECT * INTO v_existing FROM reward_redemptions WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key;
      IF FOUND THEN
        v_same := (
          v_existing.awin_promotion_id IS NOT DISTINCT FROM p_promotion_id
          OR COALESCE(v_existing.fulfilment_data->>'awin_promotion_id', '') = p_promotion_id::TEXT
          OR EXISTS (
            SELECT 1 FROM rewards_catalogue c
            WHERE c.id = v_existing.reward_id
              AND c.slug = ('awin-promo-' || p_promotion_id::TEXT)
          )
        );
        IF NOT v_same THEN
          RETURN jsonb_build_object('ok', false, 'error', 'idempotency_conflict');
        END IF;
        RETURN jsonb_build_object(
          'ok', true, 'repeat', true, 'redemption_id', v_existing.id,
          'creds_spent', v_existing.creds_spent, 'balance', COALESCE(v_flexi, 0) + COALESCE(v_reward_bal, 0),
          'status', v_existing.status, 'voucher_code', v_existing.voucher_token,
          'fulfilment_data', v_existing.fulfilment_data, 'reward_id', v_existing.reward_id,
          'awin_promotion_id', v_existing.awin_promotion_id
        );
      END IF;
    END IF;
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION redeem_reward_atomic(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION redeem_reward_atomic(UUID, UUID, TEXT) TO service_role;
REVOKE ALL ON FUNCTION unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB) TO service_role;
