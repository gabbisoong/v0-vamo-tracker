-- Storage bucket and policies for evidence uploads
-- Bucket "evidence" should already be created in Supabase dashboard
-- This migration adds the RLS policies

-- Policy: Users can upload to their own folder
CREATE POLICY "Users can upload own evidence"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'evidence' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can view their own files
CREATE POLICY "Users can view own evidence"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'evidence' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can delete their own files
CREATE POLICY "Users can delete own evidence"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'evidence' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can update their own files (for upsert operations)
CREATE POLICY "Users can update own evidence"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'evidence' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
