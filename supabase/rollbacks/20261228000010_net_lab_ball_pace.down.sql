-- Rolls back 20261228000010_net_lab_ball_pace.sql. Removes only the new column and its check; ball_speed_kph and every other column are untouched.
ALTER TABLE public.net_lab_balls DROP CONSTRAINT IF EXISTS net_lab_balls_ball_pace_shape;
ALTER TABLE public.net_lab_balls DROP COLUMN IF EXISTS ball_pace;
