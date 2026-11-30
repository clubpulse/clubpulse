-- Security hardening, part C (storage). Player video and image buckets are private.
--
-- What this does (idempotent):
--   1. session-videos: private, 20 MiB limit, webm/mp4 only (same as 20261124000002, restated so
--      a bucket flipped public in the dashboard is corrected on the next run).
--   2. Any other bucket whose name suggests player video or images is set private if it exists.
--      Nothing in the code reads public URLs from storage; media is served through signed URLs.
--   3. Upload policy: the object path must start with the caller's own user id (already in place for
--      session-videos; restated here so the rule lives next to the limits).
--
-- Roll back: UPDATE storage.buckets SET public = true WHERE id = '<bucket>';  (only if a bucket
-- really must be public again). Policies: DROP POLICY "session-videos: upload own folder" ON storage.objects;
-- Apply to production only after a fresh backup, by a human.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('session-videos', 'session-videos', false, 20971520, ARRAY['video/webm', 'video/mp4'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

UPDATE storage.buckets
SET public = false
WHERE public
  AND id IN ('videos', 'player-videos', 'player-images', 'player-media', 'highlights', 'clips', 'uploads', 'media');

DROP POLICY IF EXISTS "session-videos: upload own folder" ON storage.objects;
CREATE POLICY "session-videos: upload own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'session-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
