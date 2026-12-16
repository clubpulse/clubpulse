-- Net Lab: each ball's body keypoints are written by the pose service's callback (through the website, with the service role) and read only by the
-- replay page, after the same owner / linked coach / consent / junior DBS checks as the clip. They live in their own private bucket, not next to
-- the clip: the clips bucket lets a player write files in their own folder, which would let them overwrite their own keypoints.
-- This bucket has no storage policy at all, so only the service role can read or write it. JSON only, 2 MiB at most per file.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('net-lab-pose', 'net-lab-pose', false, 2097152, ARRAY['application/json'])
ON CONFLICT (id) DO NOTHING;
