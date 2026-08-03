
CREATE POLICY "media_read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media');
CREATE POLICY "media_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND public.can_write());
CREATE POLICY "media_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND public.can_write());
CREATE POLICY "media_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND public.can_write());
