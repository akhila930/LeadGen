-- ========================================
-- ADD UNIQUE CONSTRAINTS FOR DUPLICATE PREVENTION
-- ========================================

-- This migration adds unique constraints to prevent duplicate leads and customers
-- based on email and mobile phone numbers

-- ========================================
-- SECTION 1: BACKUP EXISTING DATA
-- ========================================

-- Create backup tables before applying constraints
CREATE TABLE IF NOT EXISTS leads_backup AS SELECT * FROM leads;
CREATE TABLE IF NOT EXISTS customers_backup AS SELECT * FROM customers;

-- ========================================
-- SECTION 2: IDENTIFY AND HANDLE EXISTING DUPLICATES
-- ========================================

-- Find duplicate leads by email
DO $$
DECLARE
    duplicate_record RECORD;
BEGIN
    -- Log duplicate leads by email
    FOR duplicate_record IN 
        SELECT email, COUNT(*) as count 
        FROM leads 
        GROUP BY email 
        HAVING COUNT(*) > 1
    LOOP
        RAISE NOTICE 'Duplicate lead email found: % (% records)', duplicate_record.email, duplicate_record.count;
    END LOOP;
    
    -- Log duplicate leads by mobile
    FOR duplicate_record IN 
        SELECT mobile, COUNT(*) as count 
        FROM leads 
        GROUP BY mobile 
        HAVING COUNT(*) > 1
    LOOP
        RAISE NOTICE 'Duplicate lead mobile found: % (% records)', duplicate_record.mobile, duplicate_record.count;
    END LOOP;
    
    -- Log duplicate customers by email
    FOR duplicate_record IN 
        SELECT email, COUNT(*) as count 
        FROM customers 
        GROUP BY email 
        HAVING COUNT(*) > 1
    LOOP
        RAISE NOTICE 'Duplicate customer email found: % (% records)', duplicate_record.email, duplicate_record.count;
    END LOOP;
    
    -- Log duplicate customers by mobile
    FOR duplicate_record IN 
        SELECT mobile, COUNT(*) as count 
        FROM customers 
        GROUP BY mobile 
        HAVING COUNT(*) > 1
    LOOP
        RAISE NOTICE 'Duplicate customer mobile found: % (% records)', duplicate_record.mobile, duplicate_record.count;
    END LOOP;
END $$;

-- ========================================
-- SECTION 3: CLEAN UP DUPLICATES (KEEP MOST RECENT)
-- ========================================

-- Remove duplicate leads (keep the most recent one for each email)
WITH duplicate_leads AS (
    SELECT id, email, 
           ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC) as rn
    FROM leads
)
DELETE FROM leads 
WHERE id IN (
    SELECT id FROM duplicate_leads WHERE rn > 1
);

-- Remove duplicate leads (keep the most recent one for each mobile)
WITH duplicate_leads AS (
    SELECT id, mobile, 
           ROW_NUMBER() OVER (PARTITION BY mobile ORDER BY created_at DESC) as rn
    FROM leads
)
DELETE FROM leads 
WHERE id IN (
    SELECT id FROM duplicate_leads WHERE rn > 1
);

-- Remove duplicate customers (keep the most recent one for each email)
WITH duplicate_customers AS (
    SELECT id, email, 
           ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC) as rn
    FROM customers
)
DELETE FROM customers 
WHERE id IN (
    SELECT id FROM duplicate_customers WHERE rn > 1
);

-- Remove duplicate customers (keep the most recent one for each mobile)
WITH duplicate_customers AS (
    SELECT id, mobile, 
           ROW_NUMBER() OVER (PARTITION BY mobile ORDER BY created_at DESC) as rn
    FROM customers
)
DELETE FROM customers 
WHERE id IN (
    SELECT id FROM duplicate_customers WHERE rn > 1
);

-- ========================================
-- SECTION 4: ADD UNIQUE CONSTRAINTS
-- ========================================

-- Add unique constraint for leads email
ALTER TABLE leads 
ADD CONSTRAINT unique_leads_email UNIQUE (email);

-- Add unique constraint for leads mobile
ALTER TABLE leads 
ADD CONSTRAINT unique_leads_mobile UNIQUE (mobile);

-- Add unique constraint for customers email
ALTER TABLE customers 
ADD CONSTRAINT unique_customers_email UNIQUE (email);

-- Add unique constraint for customers mobile
ALTER TABLE customers 
ADD CONSTRAINT unique_customers_mobile UNIQUE (mobile);

-- ========================================
-- SECTION 5: ADD INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for faster duplicate checking
CREATE INDEX IF NOT EXISTS idx_leads_email_lower ON leads (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_leads_mobile_clean ON leads (REGEXP_REPLACE(mobile, '[^0-9]', '', 'g'));
CREATE INDEX IF NOT EXISTS idx_customers_email_lower ON customers (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_customers_mobile_clean ON customers (REGEXP_REPLACE(mobile, '[^0-9]', '', 'g'));

-- ========================================
-- SECTION 6: CREATE HELPER FUNCTIONS
-- ========================================

-- Function to check for duplicate leads before insertion
CREATE OR REPLACE FUNCTION check_lead_duplicates(
    p_email VARCHAR(255),
    p_mobile VARCHAR(50),
    p_exclude_id UUID DEFAULT NULL
) RETURNS TABLE (
    duplicate_type VARCHAR(20),
    existing_id UUID,
    existing_name VARCHAR(255),
    existing_created_at TIMESTAMP
) AS $$
BEGIN
    -- Check for email duplicates
    RETURN QUERY
    SELECT 
        'email'::VARCHAR(20) as duplicate_type,
        l.id as existing_id,
        l.name as existing_name,
        l.created_at as existing_created_at
    FROM leads l
    WHERE LOWER(l.email) = LOWER(p_email)
    AND (p_exclude_id IS NULL OR l.id != p_exclude_id);
    
    -- Check for mobile duplicates
    RETURN QUERY
    SELECT 
        'mobile'::VARCHAR(20) as duplicate_type,
        l.id as existing_id,
        l.name as existing_name,
        l.created_at as existing_created_at
    FROM leads l
    WHERE REGEXP_REPLACE(l.mobile, '[^0-9]', '', 'g') = REGEXP_REPLACE(p_mobile, '[^0-9]', '', 'g')
    AND (p_exclude_id IS NULL OR l.id != p_exclude_id);
END;
$$ LANGUAGE plpgsql;

-- Function to check for duplicate customers before insertion
CREATE OR REPLACE FUNCTION check_customer_duplicates(
    p_email VARCHAR(255),
    p_mobile VARCHAR(50),
    p_exclude_id UUID DEFAULT NULL
) RETURNS TABLE (
    duplicate_type VARCHAR(20),
    existing_id UUID,
    existing_name VARCHAR(255),
    existing_created_at TIMESTAMP
) AS $$
BEGIN
    -- Check for email duplicates
    RETURN QUERY
    SELECT 
        'email'::VARCHAR(20) as duplicate_type,
        c.id as existing_id,
        c.name as existing_name,
        c.created_at as existing_created_at
    FROM customers c
    WHERE LOWER(c.email) = LOWER(p_email)
    AND (p_exclude_id IS NULL OR c.id != p_exclude_id);
    
    -- Check for mobile duplicates
    RETURN QUERY
    SELECT 
        'mobile'::VARCHAR(20) as duplicate_type,
        c.id as existing_id,
        c.name as existing_name,
        c.created_at as existing_created_at
    FROM customers c
    WHERE REGEXP_REPLACE(c.mobile, '[^0-9]', '', 'g') = REGEXP_REPLACE(p_mobile, '[^0-9]', '', 'g')
    AND (p_exclude_id IS NULL OR c.id != p_exclude_id);
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- VERIFICATION
-- ========================================

-- Verify constraints were added successfully
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conname IN ('unique_leads_email', 'unique_leads_mobile', 'unique_customers_email', 'unique_customers_mobile');

-- Log completion
SELECT 'Unique constraints added successfully!' as status;
