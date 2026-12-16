-- Rolls back 20261216000002_icons_by_name.sql: puts the emoji characters back on the three tables.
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
UPDATE badges b SET emoji = n.emoji FROM _icon_names n WHERE b.emoji = n.icon;
UPDATE sport_configs s SET icon_emoji = n.emoji FROM _icon_names n WHERE s.icon_emoji = n.icon;
UPDATE infamy_categories c SET emoji = n.emoji FROM _icon_names n WHERE c.emoji = n.icon;
COMMIT;
-- The seed_infamy_categories function keeps its by-name version; re-apply supabase/migrations/20261125000001_view_rls_followup.sql to restore the emoji seeds.
