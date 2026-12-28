-- Objects the repository migrations assume already exist, because production created them outside the migration files.
-- A fresh Supabase stack already has auth and storage.
--
-- VERIFIED against production on 2026-12-28 by read-only catalogue queries (no rows read). Source: MIGRATION_FIDELITY_REPORT.md.
-- Column types, defaults, nullability, constraints, policies, grants and enum labels below are production's. The functions behind
-- profiles triggers are NOT here: the repository migrations create them (and the triggers) after this file.
-- Still a gap: anything not listed in MIGRATION_FIDELITY_REPORT.md (see "Still unverified").

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- public.sport and public.user_role (labels as in production). Guarded because a later migration also creates user_role if missing.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'sport') THEN
    CREATE TYPE public.sport AS ENUM ('cricket','football','rugby','hockey','netball','fitness','athletics','swimming','cycling','tennis');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('player','volunteer','coach','club_admin','parent','merchant');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id                      uuid PRIMARY KEY,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  full_name               text NOT NULL,
  display_name            text NOT NULL,
  email                   text NOT NULL,
  phone                   text,
  avatar_url              text,
  date_of_birth           date,
  location_lat            numeric,
  location_lng            numeric,
  location_city           text,
  location_country        text NOT NULL DEFAULT 'GB',
  primary_sport           public.sport NOT NULL DEFAULT 'cricket',
  is_verified             boolean NOT NULL DEFAULT false,
  is_active               boolean NOT NULL DEFAULT true,
  onboarding_complete     boolean NOT NULL DEFAULT false,
  role                    text NOT NULL DEFAULT 'user',
  xi_user_id              uuid,
  age_confirmed_18        boolean NOT NULL DEFAULT false,
  age_confirmed_at        timestamptz,
  push_token              text,
  push_platform           text,
  push_updated_at         timestamptz,
  dob_confirmed_by        uuid,
  dob_confirmed_at        timestamptz,
  age_years               smallint,
  onboarding_completed_at timestamptz,
  batting_order           text,
  bowling_arm             text,
  bowling_type            text,
  keeps_wicket            boolean,
  player_goals            text[],
  preferred_units         text NOT NULL DEFAULT 'metric',
  club_or_academy         text,
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT profiles_dob_confirmed_by_fkey FOREIGN KEY (dob_confirmed_by) REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT profiles_email_key UNIQUE (email),
  CONSTRAINT profiles_age_years_range CHECK (age_years IS NULL OR (age_years >= 8 AND age_years <= 99)),
  CONSTRAINT profiles_batting_order_check CHECK (batting_order IS NULL OR batting_order = ANY (ARRAY['top','middle','lower'])),
  CONSTRAINT profiles_bowling_arm_check CHECK (bowling_arm IS NULL OR bowling_arm = ANY (ARRAY['right','left','ambidextrous','none'])),
  CONSTRAINT profiles_bowling_type_check CHECK (bowling_type IS NULL OR bowling_type = ANY (ARRAY['fast','medium','off_spin','leg_spin','mystery','none'])),
  CONSTRAINT profiles_club_or_academy_len_check CHECK (club_or_academy IS NULL OR char_length(club_or_academy) <= 120),
  CONSTRAINT profiles_player_goals_check CHECK (player_goals IS NULL OR cardinality(player_goals) <= 3),
  CONSTRAINT profiles_preferred_units_check CHECK (preferred_units = ANY (ARRAY['metric','imperial'])),
  CONSTRAINT profiles_push_platform_check CHECK (push_platform = ANY (ARRAY['ios','android']))
);

-- Policies: production has these four. The two "own profile" ones are granted to public (as in production).
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO public WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO public USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO public USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles: read own" ON public.profiles;
CREATE POLICY "profiles: read own" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());

-- Grants: production gives anon and authenticated only SELECT/REFERENCES/TRIGGER on the table, plus column-level UPDATE for
-- authenticated on five columns. No INSERT for either. service_role has everything.
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, REFERENCES, TRIGGER ON public.profiles TO anon, authenticated;
GRANT UPDATE (display_name, full_name, push_platform, push_token, push_updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- public.club_members: production's role column is the user_role enum (default 'player'), with UNIQUE (club_id, user_id, role).
-- Created here so the repository migration's CREATE TABLE IF NOT EXISTS is skipped; its policies, indexes and later ALTERs still run.
-- The club_id foreign key needs public.clubs, which a later migration creates, so after-migrations.sql adds it.
CREATE TABLE IF NOT EXISTS public.club_members (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id    uuid NOT NULL,
  user_id    uuid NOT NULL,
  role       public.user_role NOT NULL DEFAULT 'player',
  joined_at  timestamptz NOT NULL DEFAULT now(),
  is_active  boolean NOT NULL DEFAULT true,
  CONSTRAINT club_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT club_members_club_id_user_id_role_key UNIQUE (club_id, user_id, role)
);

-- public.creds_wallets: held by production outside the repository migrations. Definition read from the production catalogue on 2026-12-28
-- (columns, defaults, generated column, five constraints, three indexes, RLS on, one SELECT policy, default grants). Structure only.
CREATE TABLE IF NOT EXISTS public.creds_wallets (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  user_id uuid NOT NULL,
  flexi_creds_balance integer NOT NULL DEFAULT 0,
  reward_creds_balance integer NOT NULL DEFAULT 0,
  total_creds_balance integer GENERATED ALWAYS AS (flexi_creds_balance + reward_creds_balance) STORED,
  lifetime_creds_earned integer NOT NULL DEFAULT 0,
  lifetime_creds_redeemed integer NOT NULL DEFAULT 0,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT creds_wallets_pkey PRIMARY KEY (id),
  CONSTRAINT creds_wallets_user_id_key UNIQUE (user_id),
  CONSTRAINT creds_wallets_flexi_creds_balance_check CHECK (flexi_creds_balance >= 0),
  CONSTRAINT creds_wallets_reward_creds_balance_check CHECK (reward_creds_balance >= 0),
  CONSTRAINT creds_wallets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_creds_wallets_user_id ON public.creds_wallets USING btree (user_id);
ALTER TABLE public.creds_wallets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own wallet" ON public.creds_wallets;
CREATE POLICY "Users can view own wallet" ON public.creds_wallets FOR SELECT USING (auth.uid() = user_id);
GRANT ALL ON public.creds_wallets TO anon, authenticated, service_role;
