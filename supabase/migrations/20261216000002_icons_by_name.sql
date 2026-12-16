-- Icons are stored by name now, not as an emoji character. SHIFTUP draws an animated vector icon for each name
-- (src/components/icons/Glyph.tsx). This converts the emoji stored by earlier seeds, and re-creates the function
-- that seeds a new club's Hall of Infamy categories so new rows are written by name too.
-- Rollback: supabase/rollbacks/20261216000002_icons_by_name.down.sql
BEGIN;

CREATE TEMP TABLE _icon_names (emoji TEXT PRIMARY KEY, icon TEXT NOT NULL) ON COMMIT DROP;
INSERT INTO _icon_names (emoji, icon) VALUES
    ('⏰', 'alarm-clock'),
    ('📘', 'blue-book'),
    ('🧠', 'brain'),
    ('🧹', 'broom'),
    ('🧈', 'butter'),
    ('🏏', 'cricket-bat-and-ball'),
    ('👑', 'crown'),
    ('🔮', 'crystal-ball'),
    ('🌀', 'cyclone'),
    ('🎯', 'direct-hit'),
    ('🦆', 'duck'),
    ('🥇', 'first-place-medal'),
    ('💪', 'flexed-biceps'),
    ('🧤', 'gloves'),
    ('🎓', 'graduation-cap'),
    ('💯', 'hundred-points-symbol'),
    ('🪄', 'magic-wand'),
    ('🏃', 'runner'),
    ('🌱', 'seedling'),
    ('💀', 'skull'),
    ('🎰', 'slot-machine'),
    ('😈', 'smiling-face-with-horns'),
    ('💬', 'speech-balloon'),
    ('🏅', 'sports-medal'),
    ('🏆', 'trophy'),
    ('✅', 'white-heavy-check-mark');

UPDATE badges b SET emoji = n.icon FROM _icon_names n WHERE b.emoji = n.emoji;
UPDATE sport_configs s SET icon_emoji = n.icon FROM _icon_names n WHERE s.icon_emoji = n.emoji;
UPDATE infamy_categories c SET emoji = n.icon FROM _icon_names n WHERE c.emoji = n.emoji;

ALTER TABLE sport_configs ALTER COLUMN icon_emoji SET DEFAULT 'sports-medal';
ALTER TABLE infamy_categories ALTER COLUMN emoji SET DEFAULT 'trophy';

CREATE OR REPLACE FUNCTION public.seed_infamy_categories(p_club_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_club_admin(p_club_id) THEN
    RAISE EXCEPTION 'not authorised' USING ERRCODE = '42501';
  END IF;

  INSERT INTO infamy_categories (club_id, name, description, emoji, created_by) VALUES
    (p_club_id, 'The Butterfingers Award', 'Most catches dropped in a season', 'butter', auth.uid()),
    (p_club_id, 'Golden Duck King', 'Most golden ducks (out for 0 off first ball)', 'duck', auth.uid()),
    (p_club_id, 'Wide Ball Wizard', 'Most wides bowled in a season', 'magic-wand', auth.uid()),
    (p_club_id, 'The Runout King', 'Most run-outs caused (own team)', 'skull', auth.uid()),
    (p_club_id, 'Last Man Standing', 'Always the one holding everyone up after the game', 'alarm-clock', auth.uid())
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.seed_infamy_categories(p_club_id uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_infamy_categories(p_club_id uuid) TO authenticated, service_role;

COMMIT;
