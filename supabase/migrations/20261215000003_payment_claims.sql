-- One plan per person, and one player per remaining small-group spot, under concurrent checkouts.
--
-- Two plan links opened before either is paid both pass the checkout guard, and fulfilment used to
-- upsert the subscription for each of them. Two payments for the last small-group spot both saw the
-- session as full after they had each inserted, and both were refunded, leaving the spot empty.
--
-- Each function takes a row lock (or an advisory lock) and decides once. The server calls them with
-- the service role. Signed-in users cannot. Idempotent. Apply by hand after a backup. Do not apply
-- it from CI or an agent.

CREATE OR REPLACE FUNCTION public.grant_plan_if_clear(
  p_user_id uuid,
  p_role text,
  p_plan text,
  p_price_pence integer
) RETURNS boolean
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  live boolean;
BEGIN
  IF p_user_id IS NULL OR p_role IS NULL OR p_plan IS NULL THEN
    RETURN false;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text), hashtext(p_role));

  IF p_role = 'player' THEN
    SELECT status IN ('active', 'trialing', 'past_due') INTO live
    FROM public.player_subscriptions
    WHERE user_id = p_user_id;
    IF COALESCE(live, false) THEN
      RETURN false;
    END IF;

    INSERT INTO public.player_subscriptions (user_id, plan, kind, status, price_pence, updated_at)
    VALUES (p_user_id, p_plan, 'individual', 'active', p_price_pence, now())
    ON CONFLICT (user_id) DO UPDATE
      SET plan = EXCLUDED.plan,
          kind = 'individual',
          status = 'active',
          price_pence = EXCLUDED.price_pence,
          updated_at = now()
      WHERE public.player_subscriptions.status IS DISTINCT FROM 'active'
        AND public.player_subscriptions.status IS DISTINCT FROM 'trialing'
        AND public.player_subscriptions.status IS DISTINCT FROM 'past_due';
    RETURN true;
  END IF;

  IF p_role NOT IN ('coach', 'parent') THEN
    RETURN false;
  END IF;

  SELECT status IN ('active', 'trialing', 'past_due') INTO live
  FROM public.plan_subscriptions
  WHERE user_id = p_user_id AND role = p_role;
  IF COALESCE(live, false) THEN
    RETURN false;
  END IF;

  INSERT INTO public.plan_subscriptions (user_id, role, plan, status, price_pence, updated_at)
  VALUES (p_user_id, p_role, p_plan, 'active', p_price_pence, now())
  ON CONFLICT (user_id, role) DO UPDATE
    SET plan = EXCLUDED.plan,
        status = 'active',
        price_pence = EXCLUDED.price_pence,
        updated_at = now()
    WHERE public.plan_subscriptions.status IS DISTINCT FROM 'active'
      AND public.plan_subscriptions.status IS DISTINCT FROM 'trialing'
      AND public.plan_subscriptions.status IS DISTINCT FROM 'past_due';
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_plan_if_clear(uuid, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_plan_if_clear(uuid, text, text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_small_group_spot(
  p_session_id uuid,
  p_user_id uuid,
  p_payment_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_status text;
  v_max integer;
  v_count integer;
BEGIN
  SELECT status, max_players INTO v_status, v_max
  FROM public.small_group_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND OR v_status NOT IN ('published', 'assigned') THEN
    RETURN false;
  END IF;

  -- A second payment for someone who already holds the spot is not another place.
  IF EXISTS (
    SELECT 1 FROM public.small_group_bookings
    WHERE session_id = p_session_id AND user_id = p_user_id AND status = 'paid'
  ) THEN
    RETURN false;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.small_group_bookings
  WHERE session_id = p_session_id AND status = 'paid';

  IF v_count >= v_max THEN
    RETURN false;
  END IF;

  INSERT INTO public.small_group_bookings (session_id, user_id, payment_id, status)
  VALUES (p_session_id, p_user_id, p_payment_id, 'paid')
  ON CONFLICT (session_id, user_id) DO UPDATE
    SET payment_id = EXCLUDED.payment_id,
        status = 'paid'
    WHERE public.small_group_bookings.status IS DISTINCT FROM 'paid';

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_small_group_spot(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_small_group_spot(uuid, uuid, uuid) TO service_role;
