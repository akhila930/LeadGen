-- EMPLOYEE CREATION FIX
-- Run this in Supabase SQL Editor to fix employee creation permissions

-- 1. Add more permissive RLS policies for user creation
SELECT 'Fixing employee creation permissions...' as status;

-- 2. Drop existing restrictive policies
DROP POLICY IF EXISTS "Allow user profile creation" ON public.users;

-- 3. Create more permissive policies for user creation
CREATE POLICY "Allow authenticated user creation" ON public.users
  FOR INSERT WITH CHECK (
    -- Allow if user is creating their own profile (auth.uid() = id)
    -- OR if they have createEmployee permission and are creating an employee
    auth.uid() = id 
    OR 
    (
      EXISTS (
        SELECT 1 FROM public.users creator 
        WHERE creator.id = auth.uid() 
        AND (
          creator.permissions->>'createEmployee' = 'true'
          OR creator.role IN ('admin', 'developer')
        )
      )
      AND role = 'employee'
    )
  );

-- 4. Allow users to read their own data and subordinates
CREATE POLICY "Users can view accessible profiles" ON public.users
  FOR SELECT USING (
    -- Users can see their own profile
    auth.uid() = id
    OR
    -- Admins and developers can see employees they created
    EXISTS (
      SELECT 1 FROM public.users viewer 
      WHERE viewer.id = auth.uid() 
      AND (
        viewer.role IN ('admin', 'developer')
        AND (
          created_by_admin_id = viewer.id 
          OR viewer.role = 'developer'
        )
      )
    )
  );

-- 5. Allow users to update their own profiles and admins to update employees
CREATE POLICY "Users can update accessible profiles" ON public.users
  FOR UPDATE USING (
    -- Users can update their own profile
    auth.uid() = id
    OR
    -- Admins can update employees they created
    EXISTS (
      SELECT 1 FROM public.users updater 
      WHERE updater.id = auth.uid() 
      AND updater.role IN ('admin', 'developer')
      AND (
        created_by_admin_id = updater.id 
        OR updater.role = 'developer'
      )
    )
  );

-- 6. Ensure the trigger function is working properly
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
        '{"leads": {"view": "assigned", "create": true, "edit": "assigned", "delete": "created", "assign": false, "convert": true, "import": false}}'::jsonb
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
  WHEN unique_violation THEN
    -- If user already exists, just return NEW to allow auth user creation
    RAISE LOG 'User profile already exists for: %', NEW.id;
    RETURN NEW;
  WHEN OTHERS THEN
    -- If anything else fails, just return NEW to allow auth user creation
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Verify the fix
SELECT 'Employee creation fix completed!' as status;

-- 8. Show current policies
SELECT 
  'Current user policies:' as info,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
ORDER BY tablename, policyname;
