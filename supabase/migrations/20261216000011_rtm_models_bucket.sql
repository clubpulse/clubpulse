-- The RTM model files (RTMPose-m and RTMDet person, Apache-2.0 ONNX) the Analyse page loads in the browser. They are NOT in git: the owner uploads them once to this
-- private bucket, and /api/models/<name> hands a signed link to a signed-in person. No storage policy exists, so only the service role can read or write the bucket.
-- Files: rtmpose-m/end2end.onnx and rtmdet-person/end2end.onnx (the extracted end2end.onnx from the pinned official zips in netlab/netlab/models.json).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('rtm-models', 'rtm-models', false, 157286400, ARRAY['application/octet-stream', 'application/x-onnx'])
ON CONFLICT (id) DO NOTHING;
