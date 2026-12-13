-- Mandatory pre-upload safeguarding consent. Every clip upload and analysis request must carry the id of a
-- recent row here, belonging to the signed-in user. Needs public.is_shiftup_admin() from
-- 20261213000001_v6_square_marketplace.sql, so apply that first.

CREATE TABLE IF NOT EXISTS upload_consents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  uploader_role       text NOT NULL CHECK (uploader_role IN ('parent', 'coach', 'player', 'club_admin')),
  upload_surface      text NOT NULL CHECK (upload_surface IN ('analyse', 'netlab', 'balltrack', 'community', 'highlights')),
  consent_version     text NOT NULL DEFAULT 'v1',
  checkboxes_accepted jsonb NOT NULL CHECK (jsonb_typeof(checkboxes_accepted) = 'object'),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS upload_consents_user_idx ON upload_consents (user_id, created_at DESC);

ALTER TABLE upload_consents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS upload_consents_own_insert ON upload_consents;
CREATE POLICY upload_consents_own_insert ON upload_consents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS upload_consents_own_read ON upload_consents;
CREATE POLICY upload_consents_own_read ON upload_consents FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS upload_consents_admin_read ON upload_consents;
CREATE POLICY upload_consents_admin_read ON upload_consents FOR SELECT TO authenticated USING (public.is_shiftup_admin());

-- A consent is evidence: nobody edits or deletes one through the API.
REVOKE UPDATE, DELETE ON upload_consents FROM authenticated, anon;
