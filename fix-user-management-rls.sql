-- Fix User Management RLS Policies
-- This script fixes the RLS policies to allow proper user deletion and permission updates

-- 1. Drop existing restrictive policies
DROP POLICY IF EXISTS "users_delete_policy" ON public.users;
DROP POLICY IF EXISTS "users_update_policy" ON public.users;

-- 2. Create proper DELETE policy that allows developers and admins to delete users
CREATE POLICY "users_delete_policy" ON public.users
  FOR DELETE USING (
    -- Developers can delete any user (except themselves to prevent lockout)
    (
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'developer'
      )
      AND id != auth.uid()  -- Prevent self-deletion
    )
    OR
    -- Admins can delete their subordinates (employees they created)
    (
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'admin'
      )
      AND created_by_admin_id = auth.uid()
    )
    OR
    -- Service role can delete any user
    auth.jwt() ->> 'role' = 'service_role'
  );

-- 3. Create proper UPDATE policy that allows permission updates
CREATE POLICY "users_update_policy" ON public.users
  FOR UPDATE USING (
    -- Users can update their own profile
    auth.uid() = id
    OR
    -- Developers can update any user
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() AND role = 'developer'
    )
    OR
    -- Admins can update their subordinates
    (
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'admin'
      )
      AND created_by_admin_id = auth.uid()
    )
    OR
    -- Service role can update any user
    auth.jwt() ->> 'role' = 'service_role'
  );

-- 4. Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 5. Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated;

-- 6. Verify the policies are created
SELECT 
  'User management RLS policies updated!' as status,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
  AND policyname IN ('users_delete_policy', 'users_update_policy')
ORDER BY policyname;
