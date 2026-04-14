-- CHECK TABLE STRUCTURE
-- Run this to see what columns actually exist

-- Check leads table structure
SELECT 'LEADS TABLE COLUMNS:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'leads'
ORDER BY ordinal_position;

-- Check customers table structure  
SELECT 'CUSTOMERS TABLE COLUMNS:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'customers'
ORDER BY ordinal_position;

-- Check follow_ups table structure
SELECT 'FOLLOW_UPS TABLE COLUMNS:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'follow_ups'
ORDER BY ordinal_position;

-- Check users table structure
SELECT 'USERS TABLE COLUMNS:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'users'
ORDER BY ordinal_position;

-- Check if service_types table exists
SELECT 'SERVICE_TYPES TABLE:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'service_types'
ORDER BY ordinal_position;
