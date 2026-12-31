-- Analysis stills: a linked coach may read a junior only with photo consent. Unknown age fails closed.
-- Players read their own folder. Verified parents still need photo consent. Coaches of known adults keep the read.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
ALTER TABLE public.club_members DROP CONSTRAINT IF EXISTS club_members_role_check;

GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
GRANT SELECT ON public.parent_child_links, public.child_profiles TO authenticated;
GRANT EXECUTE ON FUNCTION public.coach_may_read_analysis_stills(uuid, uuid) TO authenticated, service_role;

INSERT INTO auth.users (id, email) VALUES
  ('d0d0d0d0-0000-0000-0000-0000000000a1', 'stills-adult@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000b1', 'stills-junior@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000b2', 'stills-junior-consent@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000b3', 'stills-unknown@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000c1', 'stills-coach@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000d1', 'stills-parent@club.test'),
  ('d0d0d0d0-0000-0000-0000-0000000000e1', 'stills-stranger@club.test')
ON CONFLICT DO NOTHING;

UPDATE public.profiles SET date_of_birth = DATE '1990-01-01', full_name = 'Stills Adult', display_name = 'Stills Adult' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000a1';
UPDATE public.profiles SET date_of_birth = DATE '2014-03-03', full_name = 'Stills Junior', display_name = 'Stills Junior' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000b1';
UPDATE public.profiles SET date_of_birth = DATE '2013-04-04', full_name = 'Stills Consent', display_name = 'Stills Consent' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000b2';
UPDATE public.profiles SET date_of_birth = NULL, age_years = NULL, full_name = 'Stills Unknown', display_name = 'Stills Unknown' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000b3';
UPDATE public.profiles SET date_of_birth = DATE '1982-10-10', full_name = 'Stills Coach', display_name = 'Stills Coach' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000c1';
UPDATE public.profiles SET date_of_birth = DATE '1980-01-01', full_name = 'Stills Parent', display_name = 'Stills Parent' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000d1';
UPDATE public.profiles SET date_of_birth = DATE '1988-04-04', full_name = 'Stills Stranger', display_name = 'Stills Stranger' WHERE id = 'd0d0d0d0-0000-0000-0000-0000000000e1';

INSERT INTO public.clubs (id, name) VALUES ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Stills CC')
ON CONFLICT DO NOTHING;

INSERT INTO public.club_members (club_id, user_id, role, is_active, is_junior) VALUES
  ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000a1', 'player', true, false),
  ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'player', true, true),
  ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000b2', 'player', true, true),
  ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'coach', true, false),
  ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000d1', 'parent', true, false);

INSERT INTO public.dbs_checks (club_id, user_id, check_type, status, expiry_date)
VALUES ('d0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'enhanced', 'valid', NULL);

INSERT INTO public.coaching_listings (id, coach_user_id, club_id, title, coaching_type, scores_cost)
VALUES ('d0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Stills session', 'batting', 0);

INSERT INTO public.coaching_bookings (id, listing_id, player_user_id, coach_user_id, club_id, session_date, status) VALUES
  ('d0d0d0d0-0000-0000-0000-0000000000e1', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000a1', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed'),
  ('d0d0d0d0-0000-0000-0000-0000000000e2', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed'),
  ('d0d0d0d0-0000-0000-0000-0000000000e3', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000b2', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'completed'),
  ('d0d0d0d0-0000-0000-0000-0000000000e4', 'd0d0d0d0-0000-0000-0000-0000000000b1', 'd0d0d0d0-0000-0000-0000-0000000000b3', 'd0d0d0d0-0000-0000-0000-0000000000c1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', CURRENT_DATE, 'confirmed');

INSERT INTO public.child_profiles (id, club_id, first_name, last_name, date_of_birth, linked_user_id, photo_consent) VALUES
  ('d0d0d0d0-0000-0000-0000-0000000000f1', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Junior', 'NoConsent', DATE '2014-03-03', 'd0d0d0d0-0000-0000-0000-0000000000b1', false),
  ('d0d0d0d0-0000-0000-0000-0000000000f2', 'd0d0d0d0-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Junior', 'Consent', DATE '2013-04-04', 'd0d0d0d0-0000-0000-0000-0000000000b2', true);

INSERT INTO public.parent_child_links (parent_id, child_id, verified_at) VALUES
  ('d0d0d0d0-0000-0000-0000-0000000000d1', 'd0d0d0d0-0000-0000-0000-0000000000f1', now()),
  ('d0d0d0d0-0000-0000-0000-0000000000d1', 'd0d0d0d0-0000-0000-0000-0000000000f2', now());

INSERT INTO storage.objects (bucket_id, name) VALUES
  ('analysis-stills', 'd0d0d0d0-0000-0000-0000-0000000000a1/clip/stance.jpg'),
  ('analysis-stills', 'd0d0d0d0-0000-0000-0000-0000000000b1/clip/stance.jpg'),
  ('analysis-stills', 'd0d0d0d0-0000-0000-0000-0000000000b2/clip/stance.jpg'),
  ('analysis-stills', 'd0d0d0d0-0000-0000-0000-0000000000b3/clip/stance.jpg');

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'analysis-stills' AND public) THEN
    RAISE EXCEPTION 'analysis-stills must stay private';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'storage.objects'::regclass
      AND polname NOT IN (
        'analysis_stills_own_read', 'analysis_stills_own_write', 'analysis_stills_coach_read', 'analysis_stills_parent_read',
        'clips: under 13 need guardian consent to replace', 'clips: under 13 need guardian consent to upload',
        'coach-ball-notes: coach delete', 'coach-ball-notes: coach upload', 'coach-ball-notes: read',
        'net-lab-clips: delete own', 'net-lab-clips: read own or linked coach', 'net-lab-clips: update own', 'net-lab-clips: upload own',
        'session-videos: delete own', 'session-videos: read own or linked coach', 'session-videos: update own', 'session-videos: upload own folder'
      )
      AND pg_get_expr(polqual, polrelid) ILIKE '%analysis-stills%'
  ) THEN
    RAISE EXCEPTION 'another storage policy still opens analysis-stills';
  END IF;
  IF has_function_privilege('anon', 'public.coach_may_read_analysis_stills(uuid,uuid)', 'execute') THEN
    RAISE EXCEPTION 'anon can execute coach_may_read_analysis_stills';
  END IF;
END $$;

-- Player: own stills, including a junior without photo consent.
SELECT set_config('request.jwt.claim.sub', 'd0d0d0d0-0000-0000-0000-0000000000b1', false);
SET ROLE authenticated;
DO $$ BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'analysis-stills') <> 1 THEN
    RAISE EXCEPTION 'a junior should read only their own stills';
  END IF;
END $$;
RESET ROLE;

-- Coach of a known adult: permitted.
SELECT set_config('request.jwt.claim.sub', 'd0d0d0d0-0000-0000-0000-0000000000c1', false);
SET ROLE authenticated;
DO $$ BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000a1/%') <> 1 THEN
    RAISE EXCEPTION 'a linked coach could not read an adult still';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000b1/%') <> 0 THEN
    RAISE EXCEPTION 'a linked coach read a junior still without photo consent';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000b2/%') <> 1 THEN
    RAISE EXCEPTION 'a linked coach could not read a junior still with photo consent';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000b3/%') <> 0 THEN
    RAISE EXCEPTION 'a linked coach read stills when age was unknown';
  END IF;
END $$;
RESET ROLE;

-- Verified parent: consent required.
SELECT set_config('request.jwt.claim.sub', 'd0d0d0d0-0000-0000-0000-0000000000d1', false);
SET ROLE authenticated;
DO $$ BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000b1/%') <> 0 THEN
    RAISE EXCEPTION 'a parent read a junior still without photo consent';
  END IF;
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE 'd0d0d0d0-0000-0000-0000-0000000000b2/%') <> 1 THEN
    RAISE EXCEPTION 'a verified parent could not read a junior still with photo consent';
  END IF;
END $$;
RESET ROLE;

-- Stranger: denied.
SELECT set_config('request.jwt.claim.sub', 'd0d0d0d0-0000-0000-0000-0000000000e1', false);
SET ROLE authenticated;
DO $$ BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'analysis-stills') <> 0 THEN
    RAISE EXCEPTION 'a stranger read analysis stills';
  END IF;
END $$;
RESET ROLE;
