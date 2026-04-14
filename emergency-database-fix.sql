-- EMERGENCY DATABASE FIX FOR ADMIN CREATION
-- Copy and paste this into Supabase SQL Editor and run it

-- 1. Remove default role value that's causing conflicts
ALTER TABLE public.users 
ALTER COLUMN role DROP DEFAULT;

-- 2. Fix the trigger function to handle role from metadata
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

-- 3. Add missing RLS policy for user creation
CREATE POLICY "Users can create their own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 4. Enable RLS on service_types table if not already enabled
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;

-- 5. Verify the fix
SELECT 'Emergency database fix completed!' as status;

-- Check if trigger exists
SELECT 
  trigger_name,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Check RLS status
SELECT 
  schemaname, 
  tablename, 
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename IN ('users', 'service_types')
ORDER BY tablename;
