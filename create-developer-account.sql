-- Create a new developer account
-- Replace the email and name with your desired values

-- 1. First, create the auth user (this will generate a UUID)
-- Note: You'll need to do this through Supabase Auth UI or use the admin API

-- 2. Insert into users table (replace the values below)
INSERT INTO public.users (
  id,
  name,
  email,
  role,
  permissions,
  service_type_access,
  created_at,
  updated_at
) VALUES (
  -- Replace this UUID with the one generated from auth.users
  '00000000-0000-0000-0000-000000000000', -- REPLACE WITH ACTUAL AUTH USER ID
  'New Developer Name', -- REPLACE WITH ACTUAL NAME
  'newdev@example.com', -- REPLACE WITH ACTUAL EMAIL
  'developer',
  '{"canManageUsers": true, "canManageLeads": true, "canManageCustomers": true, "canViewReports": true, "canManageSettings": true}'::jsonb,
  ARRAY['training', 'advisory', 'insurance']::service_type[],
  NOW(),
  NOW()
);

-- 3. Verify the user was created
SELECT 
  id,
  name,
  email,
  role,
  permissions,
  created_at
FROM public.users 
WHERE email = 'newdev@example.com'; -- REPLACE WITH THE EMAIL YOU USED
