-- Fix developer user permissions
-- Run this in Supabase SQL Editor

-- First, let's check if the developer user exists
SELECT * FROM auth.users WHERE email = 'developer@example.com';

-- Update or insert the developer user profile with correct permissions
INSERT INTO public.users (
  id,
  name,
  email,
  role,
  position,
  permissions,
  service_type_access,
  created_at,
  updated_at
) VALUES (
  (SELECT id FROM auth.users WHERE email = 'developer@example.com' LIMIT 1),
  'Developer User',
  'developer@example.com',
  'developer',
  'System Developer',
  '{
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
    },
    "viewUsers": true,
    "createAdmin": true,
    "createEmployee": true,
    "serviceTypes": ["training", "wealth", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"]
  }',
  '["training", "wealth", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"]',
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  position = EXCLUDED.position,
  permissions = EXCLUDED.permissions,
  service_type_access = EXCLUDED.service_type_access,
  updated_at = NOW();

-- Verify the update
SELECT id, name, email, role, permissions FROM public.users WHERE email = 'developer@example.com';
