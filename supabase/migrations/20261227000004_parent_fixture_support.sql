-- Parent fixture check-in and matchday support (27 December 2026).
--
-- DO NOT APPLY TO PRODUCTION until a backup is taken. Additive and idempotent: safe to run twice.
-- Records a parent's fixture check-in and matchday transport/support, once for each fixture.
-- Writes go through the server (service role). Parents may read only their own rows.
-- Scores for v1_parent_checkin and v1_parent_transport are awarded by the app after a successful save.
--
-- Rollback:
--   DROP TABLE IF EXISTS parent_fixture_support;

CREATE TABLE IF NOT EXISTS parent_fixture_support (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('checkin', 'transport')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (parent_id, fixture_id, kind)
);

CREATE INDEX IF NOT EXISTS parent_fixture_support_parent_idx
  ON parent_fixture_support (parent_id, fixture_id);

ALTER TABLE parent_fixture_support ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "parent_fixture_support: own read" ON parent_fixture_support;
CREATE POLICY "parent_fixture_support: own read" ON parent_fixture_support
  FOR SELECT TO authenticated
  USING (parent_id = (SELECT auth.uid()));

REVOKE ALL ON public.parent_fixture_support FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.parent_fixture_support FROM authenticated;
GRANT SELECT ON public.parent_fixture_support TO authenticated;
