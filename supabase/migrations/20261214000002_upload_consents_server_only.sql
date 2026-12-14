-- Consent rows are evidence recorded by the server (service role) after it has checked the
-- uploader is allowed to use that role. A signed-in user, including a junior, must not be able
-- to insert a row and satisfy the upload gate. Reads stay as they are.
--
-- Not applied by this change. Apply on staging first, after 20261214000001_upload_consents.sql.

DROP POLICY IF EXISTS upload_consents_own_insert ON public.upload_consents;

REVOKE INSERT, UPDATE, DELETE ON public.upload_consents FROM PUBLIC, anon, authenticated;
