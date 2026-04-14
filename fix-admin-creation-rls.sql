-- Fix RLS policies to allow admins to create other admins
-- Run this in your Supabase SQL editor

-- First, let's see the current policies
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
  AND cmd = 'INSERT'
ORDER BY policyname;

-- Drop the restrictive admin policy
DROP POLICY IF EXISTS "Admins can create employees" ON public.users;

-- Create a new policy that allows admins to create both employees AND other admins
CREATE POLICY "Admins can create users" ON public.users
  FOR INSERT WITH CHECK (
    get_user_role(auth.uid()) = 'admin' AND 
    role IN ('admin', 'employee', 'relationship_manager', 'operations_executive', 'accountant', 'senior_sales_manager', 'junior_sales_manager', 'manager', 'executive')
  );

-- Also ensure we have a policy for developers (should already exist)
-- This is just to make sure it exists
CREATE POLICY "Developers can create users" ON public.users
  FOR INSERT WITH CHECK (get_user_role(auth.uid()) = 'developer')
  ON CONFLICT DO NOTHING;

-- Create a policy for self-creation during signup
CREATE POLICY "Users can create their own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id)
  ON CONFLICT DO NOTHING;

-- Verify the new policies
SELECT 
  'Updated policies:' as status,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
  AND cmd = 'INSERT'
ORDER BY policyname;

-- Test the get_user_role function to make sure it works
SELECT 
  'Testing get_user_role function:' as test,
  get_user_role(auth.uid()) as current_user_role;

-- Show current user info for debugging
SELECT 
  'Current user info:' as info,
  auth.uid() as user_id,
  auth.email() as email,
  get_user_role(auth.uid()) as role;
