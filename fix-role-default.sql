-- Fix the default role issue in users table
-- Run this in Supabase SQL Editor

-- Remove the default value from the role column
ALTER TABLE public.users
ALTER COLUMN role DROP DEFAULT;

-- Update the trigger function to use role from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, permissions)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'employee')::user_role,
    CASE
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'admin' THEN
        '{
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
        }'::jsonb
      WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'employee') = 'developer' THEN
        '{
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
        }'::jsonb
      ELSE
        '{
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
        }'::jsonb
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify the change
\d public.users;
