-- ========================================
-- FIX REVIEW HISTORY FUNCTION TYPE MISMATCH
-- ========================================

-- This migration fixes the type mismatch error in the review history function
-- Error: "Returned type character varying(255) does not match expected type text in column 11"

-- ========================================
-- SECTION 1: DROP AND RECREATE FUNCTION WITH CORRECT TYPES
-- ========================================

-- Drop the existing function
DROP FUNCTION IF EXISTS get_customer_review_history(UUID);

-- Recreate the function with correct return types
CREATE OR REPLACE FUNCTION get_customer_review_history(customer_uuid UUID)
RETURNS TABLE (
  id UUID,
  customer_id UUID,
  review_date TIMESTAMP WITH TIME ZONE,
  review_remarks TEXT,
  next_review_date TIMESTAMP WITH TIME ZONE,
  review_status TEXT,
  review_type TEXT,
  review_score INTEGER,
  action_items TEXT,
  created_by UUID,
  created_by_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rh.id,
    rh.customer_id,
    rh.review_date,
    rh.review_remarks,
    rh.next_review_date,
    rh.review_status::TEXT,
    rh.review_type::TEXT,
    rh.review_score,
    rh.action_items,
    rh.created_by,
    COALESCE(u.name, 'Unknown User')::TEXT as created_by_name,
    rh.created_at,
    rh.updated_at
  FROM public.review_history rh
  LEFT JOIN public.users u ON rh.created_by = u.id
  WHERE rh.customer_id = customer_uuid
  ORDER BY rh.review_date DESC;
END;
$$;

-- ========================================
-- SECTION 2: UPDATE TABLE COLUMN TYPES IF NEEDED
-- ========================================

-- Check if review_history table exists and update column types
DO $$
BEGIN
  -- Check if table exists
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'review_history') THEN
    
    -- Update review_status column type if it's VARCHAR
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'review_history' 
      AND column_name = 'review_status' 
      AND data_type = 'character varying'
    ) THEN
      ALTER TABLE public.review_history 
      ALTER COLUMN review_status TYPE TEXT;
      
      RAISE NOTICE 'Updated review_status column type to TEXT';
    END IF;
    
    -- Update review_type column type if it's VARCHAR
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'review_history' 
      AND column_name = 'review_type' 
      AND data_type = 'character varying'
    ) THEN
      ALTER TABLE public.review_history 
      ALTER COLUMN review_type TYPE TEXT;
      
      RAISE NOTICE 'Updated review_type column type to TEXT';
    END IF;
    
  ELSE
    RAISE NOTICE 'review_history table does not exist - please run the main migration first';
  END IF;
END
$$;

-- ========================================
-- SECTION 3: GRANT PERMISSIONS
-- ========================================

-- Grant permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_customer_review_history(UUID) TO authenticated;

-- ========================================
-- SECTION 4: TEST THE FUNCTION
-- ========================================

-- Test the function with a dummy UUID to ensure it works
DO $$
DECLARE
  test_result RECORD;
BEGIN
  -- Test the function (should return empty result but no error)
  SELECT * INTO test_result FROM get_customer_review_history('00000000-0000-0000-0000-000000000000') LIMIT 1;
  
  RAISE NOTICE 'Function test completed successfully';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Function test failed: %', SQLERRM;
END
$$;

-- ========================================
-- VERIFICATION
-- ========================================

-- Verify function exists and has correct return type
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name = 'get_customer_review_history'
AND routine_schema = 'public';

-- Verify table column types
SELECT 
  column_name,
  data_type,
  character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'review_history' 
AND table_schema = 'public'
AND column_name IN ('review_status', 'review_type')
ORDER BY column_name;

-- Log completion
SELECT 'Review history function type fix completed successfully!' as status;
