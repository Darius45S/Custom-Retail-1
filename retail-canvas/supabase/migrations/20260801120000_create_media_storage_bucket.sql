-- The media_read/insert/update/delete policies in the previous migration reference
-- storage.objects rows with bucket_id = 'media', but the bucket itself was never
-- created, so all uploads would fail with "Bucket not found". Create it here.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('media', 'media', true, 524288000)
ON CONFLICT (id) DO NOTHING;
