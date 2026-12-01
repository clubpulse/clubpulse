-- Club dashboard: who holds which dashboard role, and the tables each role's view will read.
--
-- DRAFT. NOT APPLIED to any database, and not applied to production by this file being merged.
-- This file lives in supabase/drafts so `supabase db push` does not apply it. Version 20261130000002
-- belongs to supabase/migrations/20261130000002_rls_hardening.sql only.
-- Nothing in the app reads these tables yet: the dashboard runs on example data (src/lib/club-dashboard/fixtures.ts). Idempotent.
--
-- The rule behind every policy: a role gets its own tables and no others.
--   * head_coach       club-wide pillar and age-group aggregates, and coach activity. No row for any player.
--   * age_group_coach  the players of their own age group only (club_dashboard_players), nothing from other squads.
--   * admin            usage, plan and membership counts. No row for any person.
--   * welfare_officer  welfare flags, consent progress and the alert log. No scores, drills or technique data.
-- anon has no access. Writes are by the service role (the jobs that fill these), never by a browser session.

CREATE TABLE IF NOT EXISTS public.club_dashboard_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('head_coach', 'age_group_coach', 'admin', 'welfare_officer')),
  -- Only for age_group_coach: the one squad they may see.
  age_group TEXT CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((role = 'age_group_coach') = (age_group IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS club_dashboard_roles_key_idx ON public.club_dashboard_roles (club_id, user_id, role, COALESCE(age_group, ''));
CREATE INDEX IF NOT EXISTS club_dashboard_roles_user_idx ON public.club_dashboard_roles (user_id) WHERE is_active;

-- Weekly club-wide pillar averages, out of 100. Aggregates: no player id. Community is not a column: it is off.
CREATE TABLE IF NOT EXISTS public.club_pillar_weekly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  age_group TEXT CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  squad_size INTEGER NOT NULL CHECK (squad_size >= 0),
  technique NUMERIC CHECK (technique BETWEEN 0 AND 100),
  wellness NUMERIC CHECK (wellness BETWEEN 0 AND 100),
  academy NUMERIC CHECK (academy BETWEEN 0 AND 100),
  overall NUMERIC CHECK (overall BETWEEN 0 AND 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS club_pillar_weekly_key_idx ON public.club_pillar_weekly (club_id, week_start, COALESCE(age_group, ''));

CREATE TABLE IF NOT EXISTS public.club_coach_activity_weekly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  age_group TEXT CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  week_start DATE NOT NULL,
  sessions_reviewed INTEGER NOT NULL DEFAULT 0 CHECK (sessions_reviewed >= 0),
  drills_set INTEGER NOT NULL DEFAULT 0 CHECK (drills_set >= 0),
  UNIQUE (club_id, coach_user_id, week_start)
);

-- One row per player and week for the age-group coach. Low confidence means no score and no work-on flag are stored.
CREATE TABLE IF NOT EXISTS public.club_dashboard_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  age_group TEXT NOT NULL CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  week_start DATE NOT NULL,
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  overall NUMERIC CHECK (overall BETWEEN 0 AND 100),
  focus TEXT CHECK (focus IS NULL OR char_length(focus) <= 120),
  sessions INTEGER NOT NULL DEFAULT 0 CHECK (sessions >= 0),
  drills_set INTEGER NOT NULL DEFAULT 0 CHECK (drills_set >= 0),
  drills_done INTEGER NOT NULL DEFAULT 0 CHECK (drills_done >= 0),
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'doubtful', 'unavailable')),
  UNIQUE (club_id, player_id, week_start),
  CHECK (confidence <> 'low' OR (overall IS NULL AND focus IS NULL))
);
CREATE INDEX IF NOT EXISTS club_dashboard_players_squad_idx ON public.club_dashboard_players (club_id, age_group, week_start DESC);

-- Counts only, for the admin.
CREATE TABLE IF NOT EXISTS public.club_usage_weekly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  active_users INTEGER NOT NULL DEFAULT 0 CHECK (active_users >= 0),
  sessions_analysed INTEGER NOT NULL DEFAULT 0 CHECK (sessions_analysed >= 0),
  members_total INTEGER NOT NULL DEFAULT 0 CHECK (members_total >= 0),
  members_playing INTEGER NOT NULL DEFAULT 0 CHECK (members_playing >= 0),
  members_junior INTEGER NOT NULL DEFAULT 0 CHECK (members_junior >= 0),
  members_coach INTEGER NOT NULL DEFAULT 0 CHECK (members_coach >= 0),
  members_parent INTEGER NOT NULL DEFAULT 0 CHECK (members_parent >= 0),
  UNIQUE (club_id, week_start)
);

CREATE TABLE IF NOT EXISTS public.club_plan_summary (
  club_id UUID PRIMARY KEY REFERENCES public.clubs(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'past due', 'cancelled')),
  seats_used INTEGER NOT NULL DEFAULT 0 CHECK (seats_used >= 0),
  seats_included INTEGER NOT NULL DEFAULT 0 CHECK (seats_included >= 0),
  renews_on DATE,
  last_invoice TEXT CHECK (last_invoice IN ('paid', 'open', 'failed')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Welfare: the only place a player's welfare or consent status sits. No technique or performance column here.
CREATE TABLE IF NOT EXISTS public.club_welfare_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  age_group TEXT CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  kind TEXT NOT NULL CHECK (kind IN ('injury', 'wellbeing')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'monitoring', 'closed')),
  note TEXT CHECK (note IS NULL OR char_length(note) <= 500),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS club_welfare_flags_club_idx ON public.club_welfare_flags (club_id, status, opened_at DESC);

CREATE TABLE IF NOT EXISTS public.club_consent_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  age_group TEXT CHECK (age_group IN ('U11', 'U13', 'U15', 'U17')),
  is_junior BOOLEAN NOT NULL DEFAULT FALSE,
  age_verified BOOLEAN NOT NULL DEFAULT FALSE,
  guardian_consent BOOLEAN NOT NULL DEFAULT FALSE,
  filming_consent TEXT NOT NULL DEFAULT 'pending' CHECK (filming_consent IN ('granted', 'pending', 'declined')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (club_id, player_id)
);

CREATE TABLE IF NOT EXISTS public.club_welfare_alert_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('flag opened', 'flag closed', 'consent reminder', 'age check failed')),
  summary TEXT NOT NULL CHECK (char_length(summary) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS club_welfare_alert_log_club_idx ON public.club_welfare_alert_log (club_id, created_at DESC);

-- Does the signed-in person hold this dashboard role in this club (and, for a squad, this age group)?
-- SECURITY DEFINER only so the policies below can ask it without the caller being able to read club_dashboard_roles for others.
CREATE OR REPLACE FUNCTION public.club_dashboard_has_role(p_club UUID, p_role TEXT, p_age_group TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_dashboard_roles r
    WHERE r.club_id = p_club AND r.user_id = auth.uid() AND r.role = p_role AND r.is_active
      AND (p_age_group IS NULL OR r.age_group = p_age_group)
  );
$$;
REVOKE ALL ON FUNCTION public.club_dashboard_has_role(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.club_dashboard_has_role(UUID, TEXT, TEXT) TO authenticated, service_role;

ALTER TABLE public.club_dashboard_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_pillar_weekly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_coach_activity_weekly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_dashboard_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_usage_weekly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_plan_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_welfare_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_consent_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_welfare_alert_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.club_dashboard_roles, public.club_pillar_weekly, public.club_coach_activity_weekly, public.club_dashboard_players,
  public.club_usage_weekly, public.club_plan_summary, public.club_welfare_flags, public.club_consent_status, public.club_welfare_alert_log
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.club_dashboard_roles, public.club_pillar_weekly, public.club_coach_activity_weekly, public.club_dashboard_players,
  public.club_usage_weekly, public.club_plan_summary, public.club_welfare_flags, public.club_consent_status, public.club_welfare_alert_log
  TO authenticated;
GRANT ALL ON public.club_dashboard_roles, public.club_pillar_weekly, public.club_coach_activity_weekly, public.club_dashboard_players,
  public.club_usage_weekly, public.club_plan_summary, public.club_welfare_flags, public.club_consent_status, public.club_welfare_alert_log
  TO service_role;

-- A person reads their own role rows, nothing else.
DROP POLICY IF EXISTS club_dashboard_roles_select ON public.club_dashboard_roles;
CREATE POLICY club_dashboard_roles_select ON public.club_dashboard_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Head coach: aggregates and coach activity.
DROP POLICY IF EXISTS club_pillar_weekly_select ON public.club_pillar_weekly;
CREATE POLICY club_pillar_weekly_select ON public.club_pillar_weekly FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'head_coach'));

DROP POLICY IF EXISTS club_coach_activity_select ON public.club_coach_activity_weekly;
CREATE POLICY club_coach_activity_select ON public.club_coach_activity_weekly FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'head_coach'));

-- Age-group coach: their own squad's rows only. The head coach and the admin do not get player rows.
DROP POLICY IF EXISTS club_dashboard_players_select ON public.club_dashboard_players;
CREATE POLICY club_dashboard_players_select ON public.club_dashboard_players FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'age_group_coach', age_group));

-- Admin: counts, plan and billing.
DROP POLICY IF EXISTS club_usage_weekly_select ON public.club_usage_weekly;
CREATE POLICY club_usage_weekly_select ON public.club_usage_weekly FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'admin'));

DROP POLICY IF EXISTS club_plan_summary_select ON public.club_plan_summary;
CREATE POLICY club_plan_summary_select ON public.club_plan_summary FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'admin'));

-- Welfare officer: welfare, consent and the alert log.
DROP POLICY IF EXISTS club_welfare_flags_select ON public.club_welfare_flags;
CREATE POLICY club_welfare_flags_select ON public.club_welfare_flags FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'welfare_officer'));

DROP POLICY IF EXISTS club_consent_status_select ON public.club_consent_status;
CREATE POLICY club_consent_status_select ON public.club_consent_status FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'welfare_officer'));

DROP POLICY IF EXISTS club_welfare_alert_log_select ON public.club_welfare_alert_log;
CREATE POLICY club_welfare_alert_log_select ON public.club_welfare_alert_log FOR SELECT TO authenticated
  USING (public.club_dashboard_has_role(club_id, 'welfare_officer'));
