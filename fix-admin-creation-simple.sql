-- Simple fix for admin creation issues
-- Run each section separately in Supabase SQL Editor

-- Step 1: Remove the default value from the role column
ALTER TABLE public.users 
ALTER COLUMN role DROP DEFAULT;

-- Step 2: Update the trigger function to use role from metadata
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
    }'::jsonb;
    user_service_types := ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[];
  ELSIF user_role = 'developer' THEN
    user_permissions := '{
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
    }'::jsonb;
    user_service_types := ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[];
  ELSE
    user_permissions := '{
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
