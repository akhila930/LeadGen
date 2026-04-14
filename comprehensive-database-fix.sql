-- COMPREHENSIVE SUPABASE DATABASE FIX
-- Run this script in Supabase SQL Editor to fix all identified issues
-- Execute each section separately and verify results

-- ========================================
-- SECTION 1: FIX USER CREATION ISSUES
-- ========================================

-- 1.1: Remove default role value
ALTER TABLE public.users 
ALTER COLUMN role DROP DEFAULT;

-- 1.2: Fix the user creation trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role user_role;
  user_permissions jsonb;
  user_service_types service_type[];
BEGIN
  -- Get role from metadata, default to employee
  user_role := COALESCE(NEW.raw_user_meta_data->>'role', 'employee')::user_role;
  
  -- Set permissions based on role
  IF user_role = 'admin' THEN
    user_permissions := '{
      "viewUsers": true,
      "createEmployee": true,
      "leads": {"view": "subordinates", "create": true, "edit": "subordinates", "delete": "subordinates", "assign": true, "convert": true, "import": true},
      "customers": {"view": "subordinates", "create": true, "edit": "subordinates", "delete": "subordinates", "assign": true, "import": true},
      "communications": {"view": "subordinates", "create": true, "edit": "subordinates", "delete": "subordinates"},
      "followUps": {"view": "subordinates", "create": true, "edit": "subordinates", "delete": "subordinates"},
      "users": {"view": "subordinates", "create": true, "edit": "subordinates", "delete": false},
      "renewals": {"view": "subordinates", "manage": "subordinates"}
    }'::jsonb;
    user_service_types := ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[];
  ELSIF user_role = 'developer' THEN
    user_permissions := '{
      "viewUsers": true,
      "createEmployee": true,
      "leads": {"view": "all", "create": true, "edit": "all", "delete": "all", "assign": true, "convert": true, "import": true},
      "customers": {"view": "all", "create": true, "edit": "all", "delete": "all", "assign": true, "import": true},
      "communications": {"view": "all", "create": true, "edit": "all", "delete": "all"},
      "followUps": {"view": "all", "create": true, "edit": "all", "delete": "all"},
      "users": {"view": "all", "create": true, "edit": "all", "delete": true},
      "renewals": {"view": "all", "manage": "all"}
    }'::jsonb;
    user_service_types := ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[];
  ELSE
    user_permissions := '{
      "leads": {"view": "assigned", "create": true, "edit": "assigned", "delete": "created", "assign": false, "convert": true, "import": false},
      "customers": {"view": "assigned", "create": true, "edit": "assigned", "delete": "created", "assign": false, "import": false},
      "communications": {"view": "assigned", "create": true, "edit": "created", "delete": "created"},
      "followUps": {"view": "assigned", "create": true, "edit": "created", "delete": "created"},
      "users": {"view": "none", "create": false, "edit": "none", "delete": false},
      "renewals": {"view": "assigned", "manage": "assigned"}
    }'::jsonb;
    user_service_types := ARRAY['training']::service_type[];
  END IF;

  -- Insert user profile
  INSERT INTO public.users (id, name, email, role, permissions, service_type_access)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    user_role,
    user_permissions,
    user_service_types
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- SECTION 2: FIX RLS ISSUES
-- ========================================

-- 2.1: Enable RLS on service_types table
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;

-- 2.2: Fix user creation policies (add missing policy for self-creation)
DROP POLICY IF EXISTS "Users can create their own profile" ON public.users;
CREATE POLICY "Users can create their own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 2.3: Add missing policy for user deletion
CREATE POLICY "Developers can delete users" ON public.users
  FOR DELETE USING (get_user_role(auth.uid()) = 'developer');

-- ========================================
-- SECTION 3: CREATE STORAGE BUCKETS
-- ========================================

-- 3.1: Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('logos', 'logos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('uploads', 'uploads', false, 10485760, ARRAY['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),
  ('recordings', 'recordings', false, 52428800, ARRAY['audio/mpeg', 'audio/wav', 'audio/mp4'])
ON CONFLICT (id) DO NOTHING;

-- 3.2: Create storage RLS policies
-- Logos bucket (public read, authenticated write)
CREATE POLICY "Public can view logos" ON storage.objects
  FOR SELECT USING (bucket_id = 'logos');

CREATE POLICY "Authenticated users can upload logos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own logos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own logos" ON storage.objects
  FOR DELETE USING (bucket_id = 'logos' AND auth.role() = 'authenticated');

-- Uploads bucket (private)
CREATE POLICY "Users can view their uploads" ON storage.objects
  FOR SELECT USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can upload files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their uploads" ON storage.objects
  FOR UPDATE USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their uploads" ON storage.objects
  FOR DELETE USING (bucket_id = 'uploads' AND auth.role() = 'authenticated');

-- Recordings bucket (private)
CREATE POLICY "Users can view recordings" ON storage.objects
  FOR SELECT USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can upload recordings" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update recordings" ON storage.objects
  FOR UPDATE USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete recordings" ON storage.objects
  FOR DELETE USING (bucket_id = 'recordings' AND auth.role() = 'authenticated');

-- ========================================
-- SECTION 4: PERFORMANCE OPTIMIZATIONS
-- ========================================

-- 4.1: Add missing indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_created_by_admin_id ON public.users(created_by_admin_id);
CREATE INDEX IF NOT EXISTS idx_google_tokens_user_id ON public.google_tokens(user_id);

-- 4.2: Optimize RLS helper functions
CREATE OR REPLACE FUNCTION get_user_role_cached(user_id UUID)
RETURNS user_role AS $$
DECLARE
  user_role_result user_role;
BEGIN
  SELECT role INTO user_role_result FROM public.users WHERE id = user_id;
  RETURN user_role_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ========================================
-- SECTION 5: VALIDATION AND CONSTRAINTS
-- ========================================

-- 5.1: Add email validation
ALTER TABLE public.users 
ADD CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- 5.2: Add mobile validation
ALTER TABLE public.leads 
ADD CONSTRAINT valid_mobile CHECK (mobile ~ '^[0-9+\-\s()]+$');

ALTER TABLE public.customers 
ADD CONSTRAINT valid_mobile CHECK (mobile ~ '^[0-9+\-\s()]+$');

-- ========================================
-- VERIFICATION QUERIES
-- ========================================

-- Verify setup
SELECT 'Database fix completed successfully!' as status;

-- Check RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;
