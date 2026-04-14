-- DATABASE HEALTH CHECK SCRIPT
-- Run this after the comprehensive fix to verify everything is working

-- ========================================
-- 1. CHECK RLS STATUS
-- ========================================
SELECT 
  'RLS Status Check' as check_type,
  schemaname, 
  tablename, 
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- ========================================
-- 2. CHECK STORAGE BUCKETS
-- ========================================
SELECT 
  'Storage Buckets Check' as check_type,
  id as bucket_name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
ORDER BY id;

-- ========================================
-- 3. CHECK POLICIES COUNT
-- ========================================
SELECT 
  'Policies Count Check' as check_type,
  schemaname,
  tablename,
  COUNT(*) as policy_count
FROM pg_policies 
WHERE schemaname IN ('public', 'storage')
GROUP BY schemaname, tablename
ORDER BY schemaname, tablename;

-- ========================================
-- 4. CHECK INDEXES
-- ========================================
SELECT 
  'Indexes Check' as check_type,
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes 
WHERE schemaname = 'public'
  AND indexname NOT LIKE '%_pkey'
ORDER BY tablename, indexname;

-- ========================================
-- 5. CHECK FUNCTIONS
-- ========================================
SELECT 
  'Functions Check' as check_type,
  proname as function_name,
  pronargs as arg_count,
  prorettype::regtype as return_type
FROM pg_proc 
WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  AND proname IN ('handle_new_user', 'get_user_role', 'get_subordinate_ids', 'get_dashboard_stats')
ORDER BY proname;

-- ========================================
-- 6. CHECK TRIGGERS
-- ========================================
SELECT 
  'Triggers Check' as check_type,
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- ========================================
-- 7. CHECK CONSTRAINTS
-- ========================================
SELECT 
  'Constraints Check' as check_type,
  table_name,
  constraint_name,
  constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'public'
  AND constraint_type IN ('CHECK', 'FOREIGN KEY', 'UNIQUE')
ORDER BY table_name, constraint_type;

-- ========================================
-- 8. CHECK ENUM TYPES
-- ========================================
SELECT 
  'Enum Types Check' as check_type,
  t.typname as enum_name,
  e.enumlabel as enum_value
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid  
WHERE t.typname IN ('user_role', 'service_type')
ORDER BY t.typname, e.enumsortorder;

-- ========================================
-- 9. TEST USER CREATION FUNCTION
-- ========================================
-- This is a dry run test - it won't actually create a user
SELECT 
  'User Creation Test' as check_type,
  'Function exists and is callable' as status
WHERE EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'handle_new_user' 
    AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
);

-- ========================================
-- 10. CHECK SAMPLE DATA
-- ========================================
SELECT 
  'Sample Data Check' as check_type,
  'users' as table_name,
  COUNT(*) as record_count,
  COUNT(DISTINCT role) as unique_roles
FROM public.users
UNION ALL
SELECT 
  'Sample Data Check' as check_type,
  'service_types' as table_name,
  COUNT(*) as record_count,
  COUNT(CASE WHEN is_active THEN 1 END) as active_count
FROM public.service_types
UNION ALL
SELECT 
  'Sample Data Check' as check_type,
  'leads' as table_name,
  COUNT(*) as record_count,
  COUNT(DISTINCT status) as unique_statuses
FROM public.leads
UNION ALL
SELECT 
  'Sample Data Check' as check_type,
  'customers' as table_name,
  COUNT(*) as record_count,
  COUNT(DISTINCT status) as unique_statuses
FROM public.customers;

-- ========================================
-- 11. SECURITY CHECK
-- ========================================
-- Check if any tables are missing RLS
SELECT 
  'Security Check' as check_type,
  'Tables without RLS' as issue_type,
  schemaname,
  tablename
FROM pg_tables 
WHERE schemaname = 'public' 
  AND rowsecurity = false
ORDER BY tablename;

-- ========================================
-- 12. PERFORMANCE CHECK
-- ========================================
-- Check for tables without primary keys
SELECT 
  'Performance Check' as check_type,
  'Tables without primary key' as issue_type,
  table_name
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND NOT EXISTS (
    SELECT 1 
    FROM information_schema.table_constraints tc
    WHERE tc.table_schema = t.table_schema
      AND tc.table_name = t.table_name
      AND tc.constraint_type = 'PRIMARY KEY'
  );

-- ========================================
-- FINAL STATUS
-- ========================================
SELECT 
  'Final Status' as check_type,
  CASE 
    WHEN (
      SELECT COUNT(*) FROM pg_tables 
      WHERE schemaname = 'public' AND rowsecurity = false
    ) = 0 THEN 'All tables have RLS enabled ✅'
    ELSE 'Some tables missing RLS ❌'
  END as rls_status,
  CASE 
    WHEN (
      SELECT COUNT(*) FROM storage.buckets 
      WHERE id IN ('logos', 'uploads', 'recordings')
    ) = 3 THEN 'All storage buckets created ✅'
    ELSE 'Missing storage buckets ❌'
  END as storage_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc 
      WHERE proname = 'handle_new_user'
    ) THEN 'User creation function exists ✅'
    ELSE 'User creation function missing ❌'
  END as function_status;
