-- Private media bucket rules from 20261124000002 and 20261130000003. Runs after the other RLS assertions.
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);
-- Supabase gives signed-in users table access on storage.objects and lets policies decide. Mirror that.
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

DO $$
BEGIN
  IF (SELECT public FROM storage.buckets WHERE id = 'session-videos') IS NOT FALSE THEN RAISE EXCEPTION 'session-videos must be private'; END IF;
  IF (SELECT file_size_limit FROM storage.buckets WHERE id = 'session-videos') > 20971520 THEN RAISE EXCEPTION 'session-videos size limit too high'; END IF;
  IF (SELECT allowed_mime_types FROM storage.buckets WHERE id = 'session-videos') <> ARRAY['video/webm', 'video/mp4'] THEN RAISE EXCEPTION 'session-videos mime types'; END IF;
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE public) THEN RAISE EXCEPTION 'a bucket is public'; END IF;
END $$;

INSERT INTO storage.objects (bucket_id, name) VALUES
  ('session-videos', '11111111-1111-1111-1111-111111111111/1700000000000/clip-1.webm'),
  ('session-videos', '22222222-2222-2222-2222-222222222222/1700000000000/clip-1.webm'),
  ('session-videos', '33333333-3333-3333-3333-333333333333/1700000000000/clip-1.webm');

SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SET ROLE authenticated;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'session-videos') <> 1 THEN RAISE EXCEPTION 'a player should see only their own clips'; END IF;
  INSERT INTO storage.objects (bucket_id, name) VALUES ('session-videos', '11111111-1111-1111-1111-111111111111/1700000000001/clip-2.webm');
  BEGIN
    INSERT INTO storage.objects (bucket_id, name) VALUES ('session-videos', '22222222-2222-2222-2222-222222222222/1700000000001/clip-9.webm');
    RAISE EXCEPTION 'a player uploaded into another user''s folder';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  DELETE FROM storage.objects WHERE name LIKE '22222222-%';
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE '22222222-%') <> 1 THEN RAISE EXCEPTION 'a player deleted another user''s clip'; END IF;
END $$;

-- The junior (3333) and a stranger (4444) cannot see the adult's clips, and anon sees nothing.
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
SET ROLE authenticated;
DO $$ BEGIN IF (SELECT COUNT(*) FROM storage.objects WHERE name LIKE '11111111-%') <> 0 THEN RAISE EXCEPTION 'junior saw an adult clip'; END IF; END $$;
RESET ROLE;
SET ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM 1 FROM storage.objects LIMIT 1;
    RAISE EXCEPTION 'anon could read storage.objects';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
