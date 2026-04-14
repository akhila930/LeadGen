-- Fix RLS policies to allow user creation
-- Run this in Supabase SQL Editor

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own data and subordinates" ON users;
DROP POLICY IF EXISTS "Users can update their own data" ON users;
DROP POLICY IF EXISTS "Users can insert their own data" ON users;

-- Create new policies that allow user creation

-- Allow users to view based on role hierarchy
CREATE POLICY "Users can view based on role" ON users
  FOR SELECT USING (
    -- Users can see their own data
    auth.uid() = id
    OR
    -- Developers can see all users
    (
      EXISTS (
        SELECT 1 FROM users 
        WHERE id = auth.uid() AND role = 'developer'
      )
    )
    OR
    -- Admins can see their subordinates
    (
      EXISTS (
        SELECT 1 FROM users 
        WHERE id = auth.uid() AND role = 'admin'
      )
      AND created_by_admin_id IN (
        SELECT id FROM users WHERE id = auth.uid()
      )
    )
  );

-- Allow users to update their own data
CREATE POLICY "Users can update their own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Allow user creation by developers and admins
CREATE POLICY "Developers and admins can create users" ON users
  FOR INSERT WITH CHECK (
    -- Developers can create any user
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'developer'
    )
    OR
    -- Admins can create employees
    (
      EXISTS (
        SELECT 1 FROM users 
        WHERE id = auth.uid() AND role = 'admin'
      )
      AND NEW.role = 'employee'
    )
  );

-- Allow user deletion by developers
CREATE POLICY "Developers can delete users" ON users
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'developer'
    )
  );

-- Also need to handle the case where the user profile is created during signup
-- Allow users to insert their own profile during registration
CREATE POLICY "Users can create their own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Update the policy to be more permissive for user creation
DROP POLICY IF EXISTS "Developers and admins can create users" ON users;
DROP POLICY IF EXISTS "Users can create their own profile" ON users;

-- Single policy for user creation
CREATE POLICY "Allow user creation" ON users
  FOR INSERT WITH CHECK (
    -- Allow if the user is creating their own profile
    auth.uid() = id
    OR
    -- Allow if a developer is creating any user
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'developer'
    )
    OR
    -- Allow if an admin is creating an employee
    (
      EXISTS (
        SELECT 1 FROM users 
        WHERE id = auth.uid() AND role = 'admin'
      )
      AND NEW.role = 'employee'
    )
  );
