-- Synthetic scenarios for the isolated test environment. Safe to run more than once.
-- Every person is an @example.test address created first through the sign-up service (scripts/test-env/seed.mjs), then
-- described here with the same tables the application uses. Nothing here touches auth, row security or the consent rules:
-- consent is a normal consent_records row from a normal parent link. All names, clubs and cricket are invented.
--
--   adult.new@example.test          new adult, nothing saved
--   adult.established@example.test  adult with 40 saved analyses, bookings, Academy progress
--   adult.paid-off@example.test     adult without a paid plan (plan is decided by the app's own rules; nothing is set here)
--   adult.independent@example.test  adult with no club (independent player)
--   junior.consented@example.test   age 14, parent linked and consent granted
--   junior.young@example.test       age 10, parent linked and consent granted (below the check-in age threshold)
--   club.admin@example.test         club administrator of the test club
--   junior.pending@example.test     under 18, no parent, no consent (locked while the lock flag is on)
--   junior.unknown-age@example.test no date of birth, no club mark
--   coach@example.test              club coach with a listing and the bookings
--   parent@example.test             parent of the consented junior

DO $$
DECLARE
  club uuid := '7e570000-0000-4000-8000-000000000001';
  listing uuid := '7e570000-0000-4000-8000-0000000000a1';
  child uuid := '7e570000-0000-4000-8000-0000000000c1';
  child2 uuid := '7e570000-0000-4000-8000-0000000000c2';
  u_ind uuid; u_jy uuid; u_admin uuid;
  u_new uuid; u_est uuid; u_off uuid; u_jc uuid; u_jp uuid; u_ju uuid; u_coach uuid; u_parent uuid;
  i int;
  sess uuid;
BEGIN
  SELECT id INTO u_new FROM auth.users WHERE email = 'adult.new@example.test';
  SELECT id INTO u_est FROM auth.users WHERE email = 'adult.established@example.test';
  SELECT id INTO u_off FROM auth.users WHERE email = 'adult.paid-off@example.test';
  SELECT id INTO u_jc FROM auth.users WHERE email = 'junior.consented@example.test';
  SELECT id INTO u_jp FROM auth.users WHERE email = 'junior.pending@example.test';
  SELECT id INTO u_ju FROM auth.users WHERE email = 'junior.unknown-age@example.test';
  SELECT id INTO u_coach FROM auth.users WHERE email = 'coach@example.test';
  SELECT id INTO u_parent FROM auth.users WHERE email = 'parent@example.test';
  SELECT id INTO u_ind FROM auth.users WHERE email = 'adult.independent@example.test';
  SELECT id INTO u_jy FROM auth.users WHERE email = 'junior.young@example.test';
  SELECT id INTO u_admin FROM auth.users WHERE email = 'club.admin@example.test';
  IF u_new IS NULL OR u_est IS NULL OR u_off IS NULL OR u_jc IS NULL OR u_jp IS NULL OR u_ju IS NULL OR u_coach IS NULL OR u_parent IS NULL OR u_ind IS NULL OR u_jy IS NULL OR u_admin IS NULL THEN
    RAISE EXCEPTION 'create the synthetic accounts first (node scripts/test-env/seed.mjs)';
  END IF;

  INSERT INTO public.clubs (id, name) VALUES (club, 'Test Park Cricket Club') ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, display_name, email, date_of_birth) VALUES
    (u_new, 'Alex New', 'Alex', 'adult.new@example.test', DATE '1995-04-02'),
    (u_est, 'Sam Established', 'Sam', 'adult.established@example.test', DATE '1990-09-14'),
    (u_off, 'Robin Unpaid', 'Robin', 'adult.paid-off@example.test', DATE '1988-01-20'),
    (u_jc, 'Jamie Consented', 'Jamie', 'junior.consented@example.test', DATE '2012-06-01'),
    (u_jp, 'Kit Pending', 'Kit', 'junior.pending@example.test', DATE '2011-11-11'),
    (u_ju, 'Morgan Unknown', 'Morgan', 'junior.unknown-age@example.test', NULL),
    (u_coach, 'Casey Coach', 'Casey', 'coach@example.test', DATE '1982-03-03'),
    (u_parent, 'Pat Parent', 'Pat', 'parent@example.test', DATE '1984-07-07'),
    (u_ind, 'Indy Independent', 'Indy', 'adult.independent@example.test', DATE '1992-02-02'),
    (u_jy, 'Ollie Young', 'Ollie', 'junior.young@example.test', DATE '2016-03-01'),
    (u_admin, 'Ash Admin', 'Ash', 'club.admin@example.test', DATE '1980-05-05')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, display_name = EXCLUDED.display_name, date_of_birth = EXCLUDED.date_of_birth;

  -- Club membership. The junior mark is the same flag a club sets.
  INSERT INTO public.club_members (club_id, user_id, role, is_active, is_junior)
  SELECT club, v.uid, v.role::public.user_role, true, v.junior FROM (VALUES
    (u_new, 'player', false), (u_est, 'player', false), (u_off, 'player', false),
    (u_jc, 'player', true), (u_jp, 'player', true), (u_jy, 'player', true), (u_coach, 'coach', false), (u_parent, 'player', false), (u_admin, 'club_admin', false)
  ) AS v(uid, role, junior)
  WHERE NOT EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club AND m.user_id = v.uid);
  -- u_ju has no club row on purpose: unknown age with no club mark.

  INSERT INTO public.user_roles (user_id, role, is_primary, club_id)
  SELECT v.uid, v.role::public.user_role, true, club FROM (VALUES
    (u_new, 'player'), (u_est, 'player'), (u_off, 'player'), (u_jc, 'player'), (u_jp, 'player'), (u_ju, 'player'), (u_ind, 'player'), (u_jy, 'player'), (u_coach, 'coach'), (u_parent, 'parent'), (u_admin, 'club_admin')
  ) AS v(uid, role)
  WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v.uid AND r.role = v.role::public.user_role);

  -- Parent link and consent for the consented junior, the way the application records them
  INSERT INTO public.child_profiles (id, club_id, first_name, last_name, date_of_birth, linked_user_id)
  VALUES (child, club, 'Jamie', 'Consented', DATE '2012-06-01', u_jc) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.parent_child_links (parent_id, child_id, relationship, is_primary, verified_at)
  SELECT u_parent, child, 'parent', true, now()
  WHERE NOT EXISTS (SELECT 1 FROM public.parent_child_links WHERE parent_id = u_parent AND child_id = child);
  INSERT INTO public.consent_records (child_id, parent_id, consent_type, action)
  SELECT child, u_parent, 'general_participation', 'granted'
  WHERE NOT EXISTS (SELECT 1 FROM public.consent_records WHERE child_id = child AND consent_type = 'general_participation');

  INSERT INTO public.child_profiles (id, club_id, first_name, last_name, date_of_birth, linked_user_id)
  VALUES (child2, club, 'Ollie', 'Young', DATE '2016-03-01', u_jy) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.parent_child_links (parent_id, child_id, relationship, is_primary, verified_at)
  SELECT u_parent, child2, 'parent', false, now()
  WHERE NOT EXISTS (SELECT 1 FROM public.parent_child_links WHERE parent_id = u_parent AND child_id = child2);
  INSERT INTO public.consent_records (child_id, parent_id, consent_type, action)
  SELECT child2, u_parent, 'general_participation', 'granted'
  WHERE NOT EXISTS (SELECT 1 FROM public.consent_records WHERE child_id = child2 AND consent_type = 'general_participation');

  -- Established adult: 40 saved analyses over 10 sessions. 40 is more than the 30 the Home assessment uses, which exercises the true total.
  IF NOT EXISTS (SELECT 1 FROM public.analysis_results WHERE user_id = u_est) THEN
    FOR i IN 1..40 LOOP
      IF (i - 1) % 4 = 0 THEN
        INSERT INTO public.technique_sessions (user_id, title, mode, hand, started_at, ball_count)
        VALUES (u_est, 'Nets session ' || ((i - 1) / 4 + 1), 'bowling', 'right', now() - ((40 - i) || ' days')::interval, 4) RETURNING id INTO sess;
      END IF;
      INSERT INTO public.analysis_results (user_id, analysis_type, created_at, session_id, coaching_paragraph, result_json)
      VALUES (u_est, 'pose', now() - ((40 - i) || ' days')::interval, sess, 'Keep the head still through release.',
        jsonb_build_object('mode', 'bowling', 'view', 'side', 'overall', 55 + (i % 30),
          'metrics', jsonb_build_array(
            jsonb_build_object('key', 'headStability', 'label', 'Head stability', 'value', 4.2, 'score', 60 + (i % 20)),
            jsonb_build_object('key', 'armStraightness', 'label', 'Bowling arm straightness', 'value', 165, 'score', 70 + (i % 15)),
            jsonb_build_object('key', 'frontKnee', 'label', 'Front knee', 'value', 150, 'score', 65 + (i % 25)))));
    END LOOP;
  END IF;

  -- Coach listing and bookings for the established adult: one confirmed, one waiting, one past
  INSERT INTO public.coaching_listings (id, coach_user_id, club_id, title, coaching_type, scores_cost, is_active)
  VALUES (listing, u_coach, club, 'Seam bowling, one to one', 'bowling', 0, true) ON CONFLICT (id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.coaching_bookings WHERE player_user_id = u_est) THEN
    INSERT INTO public.coaching_bookings (listing_id, player_user_id, coach_user_id, club_id, session_date, session_time, status, scores_paid) VALUES
      (listing, u_est, u_coach, club, CURRENT_DATE + 3, '18:30', 'confirmed', 0),
      (listing, u_est, u_coach, club, CURRENT_DATE + 7, '17:00', 'pending', 0),
      (listing, u_est, u_coach, club, CURRENT_DATE - 14, '18:00', 'completed', 0);
  END IF;
END $$;
