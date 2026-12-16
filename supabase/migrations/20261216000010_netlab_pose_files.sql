-- Net Lab: the tracker service now stores each ball's body keypoints next to its clip, as a small JSON file in the same private bucket
-- (<clip path>.pose.json). The bucket only allowed video types, so JSON is added. Nothing else about the bucket changes: it stays private,
-- 40 MiB, and the file is written and read only by the server, after the same owner / linked coach / consent / junior DBS checks as the clip.
UPDATE storage.buckets
   SET allowed_mime_types = (SELECT ARRAY(SELECT DISTINCT unnest(allowed_mime_types || ARRAY['application/json'])))
 WHERE id = 'net-lab-clips'
   AND NOT ('application/json' = ANY (allowed_mime_types));
