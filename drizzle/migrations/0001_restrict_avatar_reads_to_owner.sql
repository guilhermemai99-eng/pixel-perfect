DROP POLICY IF EXISTS "Avatar objects are publicly readable" ON storage.objects;
CREATE POLICY "Users read own avatar objects" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);