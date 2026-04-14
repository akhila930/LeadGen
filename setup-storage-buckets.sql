-- Create storage buckets for file uploads
-- Run this in Supabase SQL Editor

-- Create logos bucket for admin logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'logos',
  'logos',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Create uploads bucket for general file uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'uploads',
  'uploads',
  false,
  10485760, -- 10MB limit
  ARRAY['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
) ON CONFLICT (id) DO NOTHING;

-- Create recordings bucket for call recordings
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'recordings',
  'recordings',
  false,
  52428800, -- 50MB limit
  ARRAY['audio/mpeg', 'audio/wav', 'audio/mp4']
) ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for storage

-- Logos bucket policies (public read, authenticated write)
CREATE POLICY "Public can view logos" ON storage.objects
  FOR SELECT USING (bucket_id = 'logos');

CREATE POLICY "Authenticated users can upload logos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own logos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own logos" ON storage.objects
  FOR DELETE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

-- Uploads bucket policies (private)
CREATE POLICY "Users can view their uploads" ON storage.objects
  FOR SELECT USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can upload files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their uploads" ON storage.objects
  FOR UPDATE USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their uploads" ON storage.objects
  FOR DELETE USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

-- Recordings bucket policies (private)
CREATE POLICY "Users can view recordings" ON storage.objects
  FOR SELECT USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can upload recordings" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update recordings" ON storage.objects
  FOR UPDATE USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete recordings" ON storage.objects
  FOR DELETE USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');
