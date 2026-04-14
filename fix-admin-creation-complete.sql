-- Complete fix for admin creation issues
-- Run this in Supabase SQL Editor

-- 1. Remove the default value from the role column
ALTER TABLE public.users 
ALTER COLUMN role DROP DEFAULT;

-- 2. Update the trigger function to use role from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, permissions, service_type_access)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'employee')::user_role,
    CASE
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'admin' THEN
        '{
          "viewUsers": true,
          "createEmployee": true,
          "leads": {
            "view": "subordinates",
            "create": true,
            "edit": "subordinates",
            "delete": "subordinates",
            "assign": true,
            "convert": true,
            "import": true
          },
          "customers": {
            "view": "subordinates",
            "create": true,
            "edit": "subordinates",
            "delete": "subordinates",
            "assign": true,
            "import": true
          },
          "communications": {
            "view": "subordinates",
            "create": true,
            "edit": "subordinates",
            "delete": "subordinates"
          },
          "followUps": {
            "view": "subordinates",
            "create": true,
            "edit": "subordinates",
            "delete": "subordinates"
          },
          "users": {
            "view": "subordinates",
            "create": true,
            "edit": "subordinates",
            "delete": false
          },
          "renewals": {
            "view": "subordinates",
            "manage": "subordinates"
          }
        }'::jsonb
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'developer' THEN
        '{
          "viewUsers": true,
          "createEmployee": true,
          "leads": {
            "view": "all",
            "create": true,
            "edit": "all",
            "delete": "all",
            "assign": true,
            "convert": true,
            "import": true
          },
          "customers": {
            "view": "all",
            "create": true,
            "edit": "all",
            "delete": "all",
            "assign": true,
            "import": true
          },
          "communications": {
            "view": "all",
            "create": true,
            "edit": "all",
            "delete": "all"
          },
          "followUps": {
            "view": "all",
            "create": true,
            "edit": "all",
            "delete": "all"
          },
          "users": {
            "view": "all",
            "create": true,
            "edit": "all",
            "delete": true
          },
          "renewals": {
            "view": "all",
            "manage": "all"
          }
        }'::jsonb
      ELSE
        '{
          "leads": {
            "view": "assigned",
            "create": true,
            "edit": "assigned",
            "delete": "created",
            "assign": false,
            "convert": true,
            "import": false
          },
          "customers": {
            "view": "assigned",
            "create": true,
            "edit": "assigned",
            "delete": "created",
            "assign": false,
            "import": false
          },
          "communications": {
            "view": "assigned",
            "create": true,
            "edit": "created",
            "delete": "created"
          },
          "followUps": {
            "view": "assigned",
            "create": true,
            "edit": "created",
            "delete": "created"
          },
          "users": {
            "view": "none",
            "create": false,
            "edit": "none",
            "delete": false
          },
          "renewals": {
            "view": "assigned",
            "manage": "assigned"
          }
        }'::jsonb
    END,
    CASE
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'admin' THEN
        ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[]
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'developer' THEN
        ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[]
      ELSE
        ARRAY['training']::service_type[]
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'logos',
  'logos',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- 4. Set up RLS policies for storage
CREATE POLICY "Public can view logos" ON storage.objects
  FOR SELECT USING (bucket_id = 'logos');

CREATE POLICY "Authenticated users can upload logos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own logos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own logos" ON storage.objects
  FOR DELETE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

-- 5. Verify the changes
SELECT 'Setup complete!' as status;
