-- ========================================
-- TEST SCRIPT FOR DUPLICATE CHECK FUNCTIONS
-- ========================================

-- This script tests the duplicate check functions to ensure they work correctly

-- ========================================
-- SECTION 1: CREATE TEST DATA
-- ========================================

-- Insert test lead
INSERT INTO leads (name, email, mobile, city, status, created_by) 
VALUES ('Test Lead', 'testlead@example.com', '1234567890', 'Test City', 'new', 
        (SELECT id FROM users WHERE role = 'developer' LIMIT 1))
ON CONFLICT (email) DO NOTHING;

-- Insert test customer
INSERT INTO customers (name, email, mobile, city, status, created_by) 
VALUES ('Test Customer', 'testcustomer@example.com', '0987654321', 'Test City', 'active', 
        (SELECT id FROM users WHERE role = 'developer' LIMIT 1))
ON CONFLICT (email) DO NOTHING;

-- ========================================
-- SECTION 2: TEST DUPLICATE CHECKING
-- ========================================

-- Test 1: Check for existing lead email duplicate
SELECT 'Test 1: Lead email duplicate check' as test_name;
SELECT * FROM check_lead_duplicates('testlead@example.com', '9999999999');

-- Test 2: Check for existing lead mobile duplicate
SELECT 'Test 2: Lead mobile duplicate check' as test_name;
SELECT * FROM check_lead_duplicates('different@example.com', '1234567890');

-- Test 3: Check for non-existing lead duplicates
SELECT 'Test 3: Lead no duplicates check' as test_name;
SELECT * FROM check_lead_duplicates('nonexistent@example.com', '5555555555');

-- Test 4: Check for existing customer email duplicate
SELECT 'Test 4: Customer email duplicate check' as test_name;
SELECT * FROM check_customer_duplicates('testcustomer@example.com', '9999999999');

-- Test 5: Check for existing customer mobile duplicate
SELECT 'Test 5: Customer mobile duplicate check' as test_name;
SELECT * FROM check_customer_duplicates('different@example.com', '0987654321');

-- Test 6: Check for non-existing customer duplicates
SELECT 'Test 6: Customer no duplicates check' as test_name;
SELECT * FROM check_customer_duplicates('nonexistent@example.com', '5555555555');

-- ========================================
-- SECTION 3: TEST EXCLUSION LOGIC
-- ========================================

-- Test 7: Check exclusion works for leads (should return no results)
SELECT 'Test 7: Lead exclusion check' as test_name;
SELECT * FROM check_lead_duplicates(
    'testlead@example.com', 
    '1234567890', 
    (SELECT id FROM leads WHERE email = 'testlead@example.com' LIMIT 1)
);

-- Test 8: Check exclusion works for customers (should return no results)
SELECT 'Test 8: Customer exclusion check' as test_name;
SELECT * FROM check_customer_duplicates(
    'testcustomer@example.com', 
    '0987654321', 
    (SELECT id FROM customers WHERE email = 'testcustomer@example.com' LIMIT 1)
);

-- ========================================
-- SECTION 4: TEST PHONE NUMBER NORMALIZATION
-- ========================================

-- Test 9: Check phone number normalization (different formats, same number)
SELECT 'Test 9: Phone normalization check' as test_name;
SELECT * FROM check_lead_duplicates('different@example.com', '(123) 456-7890');
SELECT * FROM check_lead_duplicates('different@example.com', '+1-123-456-7890');
SELECT * FROM check_lead_duplicates('different@example.com', '123.456.7890');

-- ========================================
-- SECTION 5: TEST CASE SENSITIVITY
-- ========================================

-- Test 10: Check email case insensitivity
SELECT 'Test 10: Email case insensitivity check' as test_name;
SELECT * FROM check_lead_duplicates('TESTLEAD@EXAMPLE.COM', '9999999999');
SELECT * FROM check_customer_duplicates('TESTCUSTOMER@EXAMPLE.COM', '9999999999');

-- ========================================
-- SECTION 6: PERFORMANCE TEST
-- ========================================

-- Test 11: Performance test with EXPLAIN
SELECT 'Test 11: Performance analysis' as test_name;
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM check_lead_duplicates('testlead@example.com', '1234567890');

EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM check_customer_duplicates('testcustomer@example.com', '0987654321');

-- ========================================
-- SECTION 7: CLEANUP TEST DATA
-- ========================================

-- Clean up test data
DELETE FROM leads WHERE email = 'testlead@example.com';
DELETE FROM customers WHERE email = 'testcustomer@example.com';

-- ========================================
-- SECTION 8: FINAL VERIFICATION
-- ========================================

-- Verify functions exist and have correct permissions
SELECT 
    routine_name,
    routine_type,
    security_type,
    routine_definition
FROM information_schema.routines 
WHERE routine_name IN ('check_lead_duplicates', 'check_customer_duplicates')
AND routine_schema = 'public';

-- Verify indexes exist
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes 
WHERE indexname LIKE 'idx_%_email_lower' 
   OR indexname LIKE 'idx_%_mobile_clean';

-- Final status
SELECT 'All duplicate function tests completed!' as status;
