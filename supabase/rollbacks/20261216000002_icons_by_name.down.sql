-- Rolls back 20261216000002_icons_by_name.sql: puts the emoji characters back on the three tables.
BEGIN;
CREATE TEMP TABLE _icon_names (emoji TEXT PRIMARY KEY, icon TEXT NOT NULL) ON COMMIT DROP;
INSERT INTO _icon_names (emoji, icon) VALUES
    (U&'\+0023F0', 'alarm-clock'),
    (U&'\+01F4D8', 'blue-book'),
    (U&'\+01F9E0', 'brain'),
    (U&'\+01F9F9', 'broom'),
    (U&'\+01F9C8', 'butter'),
    (U&'\+01F3CF', 'cricket-bat-and-ball'),
    (U&'\+01F451', 'crown'),
    (U&'\+01F52E', 'crystal-ball'),
    (U&'\+01F300', 'cyclone'),
    (U&'\+01F3AF', 'direct-hit'),
    (U&'\+01F986', 'duck'),
    (U&'\+01F947', 'first-place-medal'),
    (U&'\+01F4AA', 'flexed-biceps'),
    (U&'\+01F9E4', 'gloves'),
    (U&'\+01F393', 'graduation-cap'),
    (U&'\+01F4AF', 'hundred-points-symbol'),
    (U&'\+01FA84', 'magic-wand'),
    (U&'\+01F3C3', 'runner'),
    (U&'\+01F331', 'seedling'),
    (U&'\+01F480', 'skull'),
    (U&'\+01F3B0', 'slot-machine'),
    (U&'\+01F608', 'smiling-face-with-horns'),
    (U&'\+01F4AC', 'speech-balloon'),
    (U&'\+01F3C5', 'sports-medal'),
    (U&'\+01F3C6', 'trophy'),
    (U&'\+002705', 'white-heavy-check-mark');
UPDATE badges b SET emoji = n.emoji FROM _icon_names n WHERE b.emoji = n.icon;
UPDATE sport_configs s SET icon_emoji = n.emoji FROM _icon_names n WHERE s.icon_emoji = n.icon;
UPDATE infamy_categories c SET emoji = n.emoji FROM _icon_names n WHERE c.emoji = n.icon;
-- Restore the previous award_match_creds (medal emoji in the commentary line, written as a Unicode escape).

-- The match-day Scores award wrote a medal emoji into the commentary line. Same function, plain text instead.
CREATE OR REPLACE FUNCTION public.award_match_creds(p_scorecard_id uuid, p_user_id uuid, p_amount integer, p_reason text)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_club_id UUID;
BEGIN
  SELECT sc.club_id INTO v_club_id FROM match_scorecards sc WHERE sc.id = p_scorecard_id;
  IF NOT EXISTS (SELECT 1 FROM club_members cm WHERE cm.club_id = v_club_id AND cm.user_id = auth.uid() AND cm.role IN ('club_admin','coach')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authorized');
  END IF;

  INSERT INTO creds_wallet (user_id, flexi_balance, reward_balance)
    VALUES (p_user_id, p_amount, 0)
    ON CONFLICT (user_id) DO UPDATE SET flexi_balance = creds_wallet.flexi_balance + p_amount, updated_at = NOW();

  UPDATE match_player_scores SET creds_awarded = creds_awarded + p_amount WHERE scorecard_id = p_scorecard_id AND user_id = p_user_id;

  INSERT INTO match_commentary (scorecard_id, message, event_type)
    VALUES (p_scorecard_id, U&'\+01F3C5\+000020' || p_user_id::TEXT || ' awarded ' || p_amount || ' Scores — ' || p_reason, 'milestone');

  RETURN jsonb_build_object('ok', true, 'awarded', p_amount);
END;
$$;
REVOKE ALL ON FUNCTION public.award_match_creds(p_scorecard_id uuid, p_user_id uuid, p_amount integer, p_reason text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_match_creds(p_scorecard_id uuid, p_user_id uuid, p_amount integer, p_reason text) TO authenticated, service_role;
-- Commentary rows already cleaned of the medal are not restored; they read fine without it.
COMMIT;
-- The seed_infamy_categories function keeps its by-name version; re-apply supabase/migrations/20261125000001_view_rls_followup.sql to restore the emoji seeds.
