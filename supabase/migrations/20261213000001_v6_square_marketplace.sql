-- SHIFTUP v6: Square UK payments, verified club members, coaching marketplace, small-group sessions.
--
-- New tables: club_enquiries, club_memberships, promo_codes, promo_redemptions, square_payments,
--   coach_pricing_sheets, coach_payout_accounts, coach_payout_audit, coach_payout_ledger,
--   small_group_sessions, small_group_bookings, small_group_interest.
-- Changed: clubs gets a rotatable join code and invite token. player_subscriptions gets Square columns.
--
-- Nothing here touches Net Lab, Academy, Wellness, Community, scores_ledger, scores_rules,
-- the sign-up date-of-birth checks or the DBS-gated coach chat.
--
-- Not applied to production by being merged. Apply on STAGING first. Safe to run more than once.

-- 0. Platform admin check (profiles.role = 'admin'), used by the policies below.
CREATE OR REPLACE FUNCTION public.is_shiftup_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin');
$$;

-- 1. Club interest from the website pricing page. Written by the server only.
CREATE TABLE IF NOT EXISTS club_enquiries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_name     TEXT NOT NULL,
  contact_name  TEXT NOT NULL,
  role          TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT,
  club_size     TEXT,
  handled       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS club_enquiries_created_idx ON club_enquiries (created_at DESC);
ALTER TABLE club_enquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS club_enquiries_admin_read ON club_enquiries;
CREATE POLICY club_enquiries_admin_read ON club_enquiries FOR SELECT USING (public.is_shiftup_admin());

-- 2. Verified club members. The 20% saving is read from here on the server, never from the browser.
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS join_code TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS invite_token TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS join_code_rotated_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS clubs_join_code_key ON clubs (join_code) WHERE join_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS clubs_invite_token_key ON clubs (invite_token) WHERE invite_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS club_memberships (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id      UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'removed')),
  verified_via TEXT CHECK (verified_via IN ('invite_link', 'join_code', 'admin_approval')),
  verified_at  TIMESTAMPTZ,
  verified_by  UUID REFERENCES auth.users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (club_id, user_id)
);
CREATE INDEX IF NOT EXISTS club_memberships_user_idx ON club_memberships (user_id) WHERE status = 'verified';
ALTER TABLE club_memberships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS club_memberships_own_read ON club_memberships;
CREATE POLICY club_memberships_own_read ON club_memberships FOR SELECT USING (user_id = auth.uid() OR public.is_shiftup_admin());
-- No client writes: joining and approving go through the server.

-- True while the member is verified AND their club still has a live club plan. It drops off by itself
-- when the plan ends or the member is removed. Boolean only, answers for the caller.
CREATE OR REPLACE FUNCTION public.is_verified_club_member(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT (uid = auth.uid() OR auth.role() = 'service_role') AND EXISTS (
    SELECT 1
    FROM club_memberships m
    JOIN club_subscriptions s ON s.club_id = m.club_id
    WHERE m.user_id = uid
      AND m.status = 'verified'
      AND s.tier <> 'free'
      AND s.status IN ('active', 'trialing', 'past_due')
  );
$$;

-- 3. Promo codes (managed in Backend Admin). `stacks` says whether it may combine with the club saving.
CREATE TABLE IF NOT EXISTS promo_codes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE,
  kind            TEXT NOT NULL CHECK (kind IN ('percent', 'fixed')),
  percent         INTEGER CHECK (percent BETWEEN 1 AND 100),
  fixed_pence     INTEGER CHECK (fixed_pence > 0),
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  stacks          BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at       TIMESTAMPTZ,
  ends_at         TIMESTAMPTZ,
  max_redemptions INTEGER CHECK (max_redemptions > 0),
  redeemed_count  INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((kind = 'percent' AND percent IS NOT NULL) OR (kind = 'fixed' AND fixed_pence IS NOT NULL))
);
ALTER TABLE promo_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS promo_codes_admin ON promo_codes;
CREATE POLICY promo_codes_admin ON promo_codes FOR ALL USING (public.is_shiftup_admin()) WITH CHECK (public.is_shiftup_admin());

CREATE TABLE IF NOT EXISTS promo_redemptions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_id    UUID NOT NULL REFERENCES promo_codes(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (promo_id, payment_id)
);
ALTER TABLE promo_redemptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS promo_redemptions_admin ON promo_redemptions;
CREATE POLICY promo_redemptions_admin ON promo_redemptions FOR SELECT USING (public.is_shiftup_admin());

-- 4. Every Square checkout. The server records the exact breakdown it charged.
CREATE TABLE IF NOT EXISTS square_payments (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind                 TEXT NOT NULL CHECK (kind IN ('plan', 'analysis_review', 'one_to_one', 'small_group')),
  ref_id               UUID,
  plan                 TEXT,
  breakdown            JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_pence          INTEGER NOT NULL CHECK (total_pence >= 0),
  status               TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'refunded', 'failed')),
  square_order_id      TEXT,
  square_payment_id    TEXT,
  square_payment_link  TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at              TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS square_payments_square_order_key ON square_payments (square_order_id) WHERE square_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS square_payments_user_idx ON square_payments (user_id, created_at DESC);
ALTER TABLE square_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS square_payments_own_read ON square_payments;
CREATE POLICY square_payments_own_read ON square_payments FOR SELECT USING (user_id = auth.uid() OR public.is_shiftup_admin());

-- Coach and Parent plans. Player plans stay in player_subscriptions, which the app already reads.
CREATE TABLE IF NOT EXISTS plan_subscriptions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role                    TEXT NOT NULL CHECK (role IN ('coach', 'parent')),
  plan                    TEXT NOT NULL,
  status                  TEXT NOT NULL DEFAULT 'active',
  price_pence             INTEGER NOT NULL,
  square_subscription_id  TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);
ALTER TABLE plan_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS plan_subscriptions_own_read ON plan_subscriptions;
CREATE POLICY plan_subscriptions_own_read ON plan_subscriptions FOR SELECT USING (user_id = auth.uid() OR public.is_shiftup_admin());

ALTER TABLE player_subscriptions ADD COLUMN IF NOT EXISTS square_customer_id TEXT;
ALTER TABLE player_subscriptions ADD COLUMN IF NOT EXISTS square_subscription_id TEXT;

-- 5. Coach pricing: two separate sheets per coach, each with its own fee setting.
CREATE TABLE IF NOT EXISTS coach_pricing_sheets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_user_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sheet_kind     TEXT NOT NULL CHECK (sheet_kind IN ('analysis', 'one_to_one')),
  price_pence    INTEGER NOT NULL CHECK (price_pence >= 1000),
  fee_mode       TEXT NOT NULL DEFAULT 'coach_100' CHECK (fee_mode IN ('coach_100', 'split_50_50', 'payer_100')),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (coach_user_id, sheet_kind)
);
ALTER TABLE coach_pricing_sheets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coach_pricing_read ON coach_pricing_sheets;
-- Prices are public on a coach's profile so a buyer can see the summary before paying.
CREATE POLICY coach_pricing_read ON coach_pricing_sheets FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS coach_pricing_own_write ON coach_pricing_sheets;
CREATE POLICY coach_pricing_own_write ON coach_pricing_sheets FOR ALL USING (coach_user_id = auth.uid()) WITH CHECK (coach_user_id = auth.uid());

-- 6. Bank details. The server encrypts sort code and account number (AES-256-GCM, key in env) before they
-- reach this table. No client can read or write it. The app shows only the masked values.
CREATE TABLE IF NOT EXISTS coach_payout_accounts (
  coach_user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  account_holder      TEXT NOT NULL,
  sort_code_enc       TEXT NOT NULL,
  account_number_enc  TEXT NOT NULL,
  sort_code_masked    TEXT NOT NULL,
  account_last4       TEXT NOT NULL,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE coach_payout_accounts ENABLE ROW LEVEL SECURITY;
-- Deliberately no policies: service role only.

CREATE TABLE IF NOT EXISTS coach_payout_audit (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_user_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action         TEXT NOT NULL CHECK (action IN ('created', 'updated')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE coach_payout_audit ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coach_payout_audit_read ON coach_payout_audit;
CREATE POLICY coach_payout_audit_read ON coach_payout_audit FOR SELECT USING (coach_user_id = auth.uid() OR public.is_shiftup_admin());

-- 7. Coach payout ledger. Square payment confirms a booking into 'pending'; completion moves it to 'available';
-- SHIFTUP Admin marks it 'paid' after the bank transfer.
CREATE TABLE IF NOT EXISTS coach_payout_ledger (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_kind        TEXT NOT NULL CHECK (source_kind IN ('analysis_review', 'one_to_one', 'small_group')),
  source_id          UUID NOT NULL,
  payment_id         UUID REFERENCES square_payments(id) ON DELETE SET NULL,
  gross_pence        INTEGER NOT NULL CHECK (gross_pence >= 0),
  fee_pence          INTEGER NOT NULL CHECK (fee_pence >= 0),
  amount_pence       INTEGER NOT NULL CHECK (amount_pence >= 0),
  state              TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'available', 'paid')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  available_at       TIMESTAMPTZ,
  paid_at            TIMESTAMPTZ,
  UNIQUE (source_kind, source_id, coach_user_id)
);
CREATE INDEX IF NOT EXISTS coach_payout_ledger_coach_idx ON coach_payout_ledger (coach_user_id, state);
ALTER TABLE coach_payout_ledger ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coach_payout_ledger_read ON coach_payout_ledger;
CREATE POLICY coach_payout_ledger_read ON coach_payout_ledger FOR SELECT USING (coach_user_id = auth.uid() OR public.is_shiftup_admin());

-- 8. Small-group sessions. Price and adverts belong to SHIFTUP Admin only.
CREATE TABLE IF NOT EXISTS small_group_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  venue             TEXT,
  starts_at         TIMESTAMPTZ NOT NULL,
  price_pence       INTEGER NOT NULL CHECK (price_pence >= 0),
  min_players       INTEGER NOT NULL DEFAULT 4 CHECK (min_players >= 1),
  max_players       INTEGER NOT NULL DEFAULT 6 CHECK (max_players >= min_players),
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'assigned', 'completed', 'cancelled')),
  assigned_coach_id UUID REFERENCES auth.users(id),
  coach_payout_pence INTEGER CHECK (coach_payout_pence >= 0),
  created_by        UUID REFERENCES auth.users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ
);
ALTER TABLE small_group_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sgs_read_published ON small_group_sessions;
CREATE POLICY sgs_read_published ON small_group_sessions FOR SELECT USING (status IN ('published', 'assigned', 'completed') OR public.is_shiftup_admin());
DROP POLICY IF EXISTS sgs_admin_write ON small_group_sessions;
CREATE POLICY sgs_admin_write ON small_group_sessions FOR ALL USING (public.is_shiftup_admin()) WITH CHECK (public.is_shiftup_admin());

CREATE TABLE IF NOT EXISTS small_group_bookings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES small_group_sessions(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id  UUID REFERENCES square_payments(id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, user_id)
);
ALTER TABLE small_group_bookings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sgb_own_read ON small_group_bookings;
CREATE POLICY sgb_own_read ON small_group_bookings FOR SELECT USING (user_id = auth.uid() OR public.is_shiftup_admin());

CREATE TABLE IF NOT EXISTS small_group_interest (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     UUID NOT NULL REFERENCES small_group_sessions(id) ON DELETE CASCADE,
  coach_user_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, coach_user_id)
);
ALTER TABLE small_group_interest ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sgi_read ON small_group_interest;
CREATE POLICY sgi_read ON small_group_interest FOR SELECT USING (coach_user_id = auth.uid() OR public.is_shiftup_admin());
-- Writes (express interest) go through the server, which checks the coach has a valid DBS check.

-- 9. Notifications for small-group adverts. Adds one kind to the existing check; the others stay.
ALTER TABLE community_notifications DROP CONSTRAINT IF EXISTS community_notifications_kind_check;
ALTER TABLE community_notifications ADD CONSTRAINT community_notifications_kind_check
  CHECK (kind IN ('connect_request','connect_accepted','parent_connection','message','guardian_request','guardian_decision','shortage_reply','parent_approval_needed','applause','small_group'));
