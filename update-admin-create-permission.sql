-- Update admin users to have createAdmin permission
-- Run this in your Supabase SQL editor

-- First, let's see what admin users we have
SELECT id, name, email, role, permissions 
FROM public.users 
WHERE role = 'admin';

-- Update all admin users to have createAdmin permission
UPDATE public.users 
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{createAdmin}',
  'true'::jsonb
)
WHERE role = 'admin';

-- Verify the update
SELECT id, name, email, role, permissions->'createAdmin' as create_admin_permission
FROM public.users 
WHERE role = 'admin';

-- Show summary
SELECT 
  COUNT(*) as total_admins,
  COUNT(CASE WHEN permissions->'createAdmin' = 'true'::jsonb THEN 1 END) as admins_with_create_permission
FROM public.users 
WHERE role = 'admin';
