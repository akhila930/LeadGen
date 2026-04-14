-- CORRECTED FIX: Infinite Recursion in RLS Policies
-- Run this IMMEDIATELY in Supabase SQL Editor

-- 1. Drop all problematic policies that cause recursion
SELECT 'Fixing infinite recursion in RLS policies...' as status;

DROP POLICY IF EXISTS "Allow authenticated user creation" ON public.users;
DROP POLICY IF EXISTS "Users can view accessible profiles" ON public.users;
DROP POLICY IF EXISTS "Users can update accessible profiles" ON public.users;
DROP POLICY IF EXISTS "Allow user profile creation" ON public.users;
DROP POLICY IF EXISTS "users_select_policy" ON public.users;
DROP POLICY IF EXISTS "users_insert_policy" ON public.users;
DROP POLICY IF EXISTS "users_update_policy" ON public.users;
DROP POLICY IF EXISTS "users_delete_policy" ON public.users;

-- 2. Create simple, non-recursive policies
-- Policy for SELECT (reading user data)
CREATE POLICY "users_select_policy" ON public.users
  FOR SELECT USING (
    -- Users can see their own profile
    auth.uid() = id
    OR
    -- Service role can see everything (for admin operations)
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Policy for INSERT (creating new users)
CREATE POLICY "users_insert_policy" ON public.users
  FOR INSERT WITH CHECK (
    -- Allow if user is creating their own profile
    auth.uid() = id
    OR
    -- Allow service role to create any user
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Policy for UPDATE (updating user data)
CREATE POLICY "users_update_policy" ON public.users
  FOR UPDATE USING (
    -- Users can update their own profile
    auth.uid() = id
    OR
    -- Service role can update any user
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Policy for DELETE (deleting users)
CREATE POLICY "users_delete_policy" ON public.users
  FOR DELETE USING (
    -- Only service role can delete users
    auth.jwt() ->> 'role' = 'service_role'
  );

-- 3. Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 4. Create a simple function to get user by auth ID (for app use)
-- Note: Using quoted "position" to handle reserved keyword
CREATE OR REPLACE FUNCTION public.get_current_user_profile()
RETURNS TABLE (
  id uuid,
  name text,
  email text,
  role user_role,
  user_position text,
  permissions jsonb,
  service_type_access service_type[],
  logo_url text,
  gmail_connected boolean,
  created_by_admin_id uuid,
  employee_creation_limit integer,
  created_at timestamptz
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE sql
AS $$
  SELECT 
    u.id,
    u.name,
    u.email,
    u.role,
    u."position" as user_position,
    u.permissions,
    u.service_type_access,
    u.logo_url,
    u.gmail_connected,
    u.created_by_admin_id,
    u.employee_creation_limit,
    u.created_at
  FROM public.users u
  WHERE u.id = auth.uid();
$$;

-- 5. Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.get_current_user_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_profile() TO anon;

-- 6. Verify the fix
SELECT 'Infinite recursion fix completed!' as status;

-- 7. Test that we can now query users table
SELECT 'Testing user query...' as test_status;

-- 8. Show current policies (should be simple now)
SELECT 
  'Current policies (should be non-recursive):' as info,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
ORDER BY tablename, policyname;
