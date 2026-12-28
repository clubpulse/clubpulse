-- Net Lab: store the pace range with its confidence and provenance for a ball.
-- NOT applied by the app or by Claude. Review, then apply to PRODUCTION Supabase (nzdejcuvqpebmcqahups) by the owner.
-- Roll back with supabase/rollbacks/20261228000010_net_lab_ball_pace.down.sql.
--
-- Additive and nullable: existing rows keep ball_speed_kph exactly as it is and get NULL here (no range is made up for them).
-- Row security is unchanged: it is per row, so the new column is covered by the existing policies on net_lab_balls.
-- The app reads and writes this column only when NET_LAB_PACE_STORED=true, so the app can be deployed before or after this file.

ALTER TABLE public.net_lab_balls
  ADD COLUMN IF NOT EXISTS ball_pace jsonb;

-- A shape check, not an estimate: when present it must be an object with a low and a high between 0 and 250, low <= high.
ALTER TABLE public.net_lab_balls DROP CONSTRAINT IF EXISTS net_lab_balls_ball_pace_shape;
ALTER TABLE public.net_lab_balls
  ADD CONSTRAINT net_lab_balls_ball_pace_shape CHECK (
    ball_pace IS NULL OR (
      jsonb_typeof(ball_pace) = 'object'
      AND jsonb_typeof(ball_pace -> 'lowKph') = 'number'
      AND jsonb_typeof(ball_pace -> 'highKph') = 'number'
      AND (ball_pace ->> 'lowKph')::numeric BETWEEN 0 AND 250
      AND (ball_pace ->> 'highKph')::numeric BETWEEN 0 AND 250
      AND (ball_pace ->> 'lowKph')::numeric <= (ball_pace ->> 'highKph')::numeric
    )
  ) NOT VALID;

COMMENT ON COLUMN public.net_lab_balls.ball_pace IS 'Pace range from the tracker (contract v2): kind, lowKph, highKph, midKph, confidence, reference, calibration, validation, methodVersion. An estimate; not validated against radar unless validation says so.';
