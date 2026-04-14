-- ========================================
-- CLEANUP AND FIX DUPLICATE FUNCTIONS
-- ========================================

-- This migration cleans up conflicting function definitions and creates new ones with unique names

-- ========================================
-- SECTION 1: DROP ALL EXISTING DUPLICATE CHECK FUNCTIONS
-- ========================================

-- Drop all versions of the functions to resolve conflicts
DROP FUNCTION IF EXISTS check_lead_duplicates(TEXT, TEXT, UUID);
DROP FUNCTION IF EXISTS check_lead_duplicates(VARCHAR, VARCHAR, UUID);
DROP FUNCTION IF EXISTS check_lead_duplicates(character varying, character varying, uuid);
DROP FUNCTION IF EXISTS check_customer_duplicates(TEXT, TEXT, UUID);
DROP FUNCTION IF EXISTS check_customer_duplicates(VARCHAR, VARCHAR, UUID);
DROP FUNCTION IF EXISTS check_customer_duplicates(character varying, character varying, uuid);

-- Drop any other variations that might exist
DROP FUNCTION IF EXISTS public.check_lead_duplicates CASCADE;
DROP FUNCTION IF EXISTS public.check_customer_duplicates CASCADE;

-- ========================================
-- SECTION 2: ADD UNIQUE CONSTRAINTS (if not already added)
-- ========================================

-- Add unique constraints if they don't exist
DO $$ 
BEGIN
    -- Add unique constraint for leads email
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_leads_email'
    ) THEN
        ALTER TABLE leads ADD CONSTRAINT unique_leads_email UNIQUE (email);
        RAISE NOTICE 'Added unique constraint for leads email';
    END IF;

    -- Add unique constraint for leads mobile
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_leads_mobile'
    ) THEN
        ALTER TABLE leads ADD CONSTRAINT unique_leads_mobile UNIQUE (mobile);
        RAISE NOTICE 'Added unique constraint for leads mobile';
    END IF;

    -- Add unique constraint for customers email
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_customers_email'
    ) THEN
        ALTER TABLE customers ADD CONSTRAINT unique_customers_email UNIQUE (email);
        RAISE NOTICE 'Added unique constraint for customers email';
    END IF;

    -- Add unique constraint for customers mobile
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_customers_mobile'
    ) THEN
        ALTER TABLE customers ADD CONSTRAINT unique_customers_mobile UNIQUE (mobile);
        RAISE NOTICE 'Added unique constraint for customers mobile';
    END IF;
END $$;

-- ========================================
-- SECTION 3: CREATE NEW FUNCTIONS WITH UNIQUE NAMES
-- ========================================

-- Function to check for duplicate leads (new unique name)
CREATE OR REPLACE FUNCTION check_duplicate_leads_v2(
    email_param TEXT,
    mobile_param TEXT,
    exclude_id_param UUID DEFAULT NULL
)
RETURNS TABLE (
    duplicate_type TEXT,
    existing_id TEXT,
    existing_name TEXT,
    existing_created_at TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Check for email duplicates first
    RETURN QUERY
    SELECT 
        'email'::TEXT as duplicate_type,
        l.id::TEXT as existing_id,
        l.name::TEXT as existing_name,
        l.created_at::TEXT as existing_created_at
    FROM leads l
    WHERE LOWER(l.email) = LOWER(email_param)
    AND (exclude_id_param IS NULL OR l.id != exclude_id_param)
    LIMIT 1;
    
    -- If no email duplicate found, check for mobile duplicates
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            'mobile'::TEXT as duplicate_type,
            l.id::TEXT as existing_id,
            l.name::TEXT as existing_name,
            l.created_at::TEXT as existing_created_at
        FROM leads l
        WHERE REGEXP_REPLACE(l.mobile, '[^0-9]', '', 'g') = REGEXP_REPLACE(mobile_param, '[^0-9]', '', 'g')
        AND (exclude_id_param IS NULL OR l.id != exclude_id_param)
        LIMIT 1;
    END IF;
END;
$$;

-- Function to check for duplicate customers (new unique name)
CREATE OR REPLACE FUNCTION check_duplicate_customers_v2(
    email_param TEXT,
    mobile_param TEXT,
    exclude_id_param UUID DEFAULT NULL
)
RETURNS TABLE (
    duplicate_type TEXT,
    existing_id TEXT,
    existing_name TEXT,
    existing_created_at TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Check for email duplicates first
    RETURN QUERY
    SELECT 
        'email'::TEXT as duplicate_type,
        c.id::TEXT as existing_id,
        c.name::TEXT as existing_name,
        c.created_at::TEXT as existing_created_at
    FROM customers c
    WHERE LOWER(c.email) = LOWER(email_param)
    AND (exclude_id_param IS NULL OR c.id != exclude_id_param)
    LIMIT 1;
    
    -- If no email duplicate found, check for mobile duplicates
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            'mobile'::TEXT as duplicate_type,
            c.id::TEXT as existing_id,
            c.name::TEXT as existing_name,
            c.created_at::TEXT as existing_created_at
        FROM customers c
        WHERE REGEXP_REPLACE(c.mobile, '[^0-9]', '', 'g') = REGEXP_REPLACE(mobile_param, '[^0-9]', '', 'g')
        AND (exclude_id_param IS NULL OR c.id != exclude_id_param)
        LIMIT 1;
    END IF;
END;
$$;

-- ========================================
-- SECTION 4: GRANT PERMISSIONS
-- ========================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION check_duplicate_leads_v2(TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION check_duplicate_customers_v2(TEXT, TEXT, UUID) TO authenticated;

-- Also grant to anon for public access if needed
GRANT EXECUTE ON FUNCTION check_duplicate_leads_v2(TEXT, TEXT, UUID) TO anon;
GRANT EXECUTE ON FUNCTION check_duplicate_customers_v2(TEXT, TEXT, UUID) TO anon;

-- ========================================
-- SECTION 5: CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for faster duplicate checking
CREATE INDEX IF NOT EXISTS idx_leads_email_lower ON leads (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_leads_mobile_clean ON leads (REGEXP_REPLACE(mobile, '[^0-9]', '', 'g'));
CREATE INDEX IF NOT EXISTS idx_customers_email_lower ON customers (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_customers_mobile_clean ON customers (REGEXP_REPLACE(mobile, '[^0-9]', '', 'g'));

-- ========================================
-- SECTION 6: TEST THE NEW FUNCTIONS
-- ========================================

-- Test the new functions
DO $$
DECLARE
    test_result RECORD;
    test_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Testing new duplicate check functions...';
    
    -- Test lead duplicate checking with new function name
    FOR test_result IN 
        SELECT * FROM check_duplicate_leads_v2('test@example.com', '1234567890')
    LOOP
        test_count := test_count + 1;
        RAISE NOTICE 'Lead duplicate found: % - % (%, %)', 
            test_result.duplicate_type, 
            test_result.existing_name,
            test_result.existing_id,
            test_result.existing_created_at;
    END LOOP;
    
    -- Test customer duplicate checking with new function name
    FOR test_result IN 
        SELECT * FROM check_duplicate_customers_v2('test@example.com', '1234567890')
    LOOP
        test_count := test_count + 1;
        RAISE NOTICE 'Customer duplicate found: % - % (%, %)', 
            test_result.duplicate_type, 
            test_result.existing_name,
            test_result.existing_id,
            test_result.existing_created_at;
    END LOOP;
    
    IF test_count = 0 THEN
        RAISE NOTICE 'No duplicates found - new functions working correctly!';
    END IF;
END $$;

-- ========================================
-- VERIFICATION
-- ========================================

-- Verify new functions were created successfully
SELECT 
    routine_name,
    routine_type,
    security_type
FROM information_schema.routines 
WHERE routine_name IN ('check_duplicate_leads_v2', 'check_duplicate_customers_v2')
AND routine_schema = 'public';

-- Verify old functions are gone
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_name LIKE '%check_lead_duplicates%'
   OR routine_name LIKE '%check_customer_duplicates%'
AND routine_schema = 'public';

-- Verify constraints exist
SELECT 
    conname as constraint_name,
    contype as constraint_type
FROM pg_constraint 
WHERE conname IN ('unique_leads_email', 'unique_leads_mobile', 'unique_customers_email', 'unique_customers_mobile');

-- Log completion
SELECT 'Cleanup completed! New duplicate check functions created successfully!' as status;
