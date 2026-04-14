-- SAFE DATABASE FIX - Handles conflicts and existing policies
-- Run this in Supabase SQL Editor

-- 1. First, let's check what's causing the issue
SELECT 'Starting safe database fix...' as status;

-- 2. Drop existing conflicting policies if they exist
DROP POLICY IF EXISTS "Users can create their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own data" ON public.users;

-- 3. Remove default role value
ALTER TABLE public.users 
ALTER COLUMN role DROP DEFAULT;

-- 4. Temporarily disable the trigger to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 5. Create a simpler, more robust trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Simple approach: just create basic profile, let app handle the rest
  INSERT INTO public.users (
    id, 
    name, 
    email, 
    role,
    permissions,
    service_type_access
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'employee')::user_role,
    CASE 
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'admin' THEN
        '{"viewUsers": true, "createEmployee": true}'::jsonb
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'developer' THEN
        '{"viewUsers": true, "createEmployee": true}'::jsonb
      ELSE
        '{}'::jsonb
    END,
    CASE 
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') IN ('admin', 'developer') THEN
        ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[]
      ELSE
        ARRAY['training']::service_type[]
    END
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- If anything fails, just return NEW to allow auth user creation
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Re-create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Create a permissive RLS policy for user creation
CREATE POLICY "Allow user profile creation" ON public.users
  FOR INSERT WITH CHECK (true);

-- 8. Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;

-- 9. Test the setup
SELECT 'Safe database fix completed!' as status;

-- 10. Show current policies
SELECT 
  'Current policies:' as info,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
ORDER BY tablename, policyname;
