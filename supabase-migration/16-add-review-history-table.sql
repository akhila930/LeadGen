-- ========================================
-- ADD REVIEW HISTORY TABLE AND FUNCTIONS
-- ========================================

-- This migration creates a review history table to track past customer reviews
-- similar to the renewal history functionality

-- ========================================
-- SECTION 1: CREATE REVIEW HISTORY TABLE
-- ========================================

-- Create review history table
CREATE TABLE IF NOT EXISTS public.review_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  review_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  review_remarks TEXT,
  next_review_date TIMESTAMP WITH TIME ZONE,
  review_status TEXT NOT NULL DEFAULT 'completed' CHECK (review_status IN ('completed', 'scheduled', 'cancelled', 'postponed')),
  review_type TEXT DEFAULT 'regular' CHECK (review_type IN ('regular', 'follow_up', 'annual', 'quarterly', 'special')),
  review_score INTEGER CHECK (review_score >= 1 AND review_score <= 5), -- Optional rating 1-5
  action_items TEXT, -- Any action items from the review
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- SECTION 2: CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_review_history_customer_id ON public.review_history(customer_id);
CREATE INDEX IF NOT EXISTS idx_review_history_review_date ON public.review_history(review_date);
CREATE INDEX IF NOT EXISTS idx_review_history_created_by ON public.review_history(created_by);
CREATE INDEX IF NOT EXISTS idx_review_history_status ON public.review_history(review_status);

-- ========================================
-- SECTION 3: CREATE RLS POLICIES
-- ========================================

-- Enable RLS on review_history table
ALTER TABLE public.review_history ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to view review history
CREATE POLICY "Users can view review history for accessible customers" ON public.review_history
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      -- Users can see review history for customers they created or are assigned to
      customer_id IN (
        SELECT id FROM public.customers 
        WHERE created_by = auth.uid() OR assigned_to = auth.uid()
      )
      OR
      -- Developers can see all review history
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'developer'
      )
      OR
      -- Admins can see review history for customers created by them or their employees
      customer_id IN (
        SELECT c.id FROM public.customers c
        JOIN public.users u ON (c.created_by = u.id OR c.assigned_to = u.id)
        WHERE u.created_by_admin_id = auth.uid() OR c.created_by = auth.uid()
      )
    )
  );

-- Policy for authenticated users to insert review history
CREATE POLICY "Users can insert review history for accessible customers" ON public.review_history
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND (
      -- Users can add review history for customers they created or are assigned to
      customer_id IN (
        SELECT id FROM public.customers 
        WHERE created_by = auth.uid() OR assigned_to = auth.uid()
      )
      OR
      -- Developers can add review history for any customer
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'developer'
      )
      OR
      -- Admins can add review history for customers created by them or their employees
      customer_id IN (
        SELECT c.id FROM public.customers c
        JOIN public.users u ON (c.created_by = u.id OR c.assigned_to = u.id)
        WHERE u.created_by_admin_id = auth.uid() OR c.created_by = auth.uid()
      )
    )
  );

-- Policy for authenticated users to update review history
CREATE POLICY "Users can update their own review history" ON public.review_history
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      created_by = auth.uid()
      OR
      -- Developers can update any review history
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'developer'
      )
    )
  );

-- Policy for authenticated users to delete review history
CREATE POLICY "Users can delete their own review history" ON public.review_history
  FOR DELETE USING (
    auth.role() = 'authenticated' AND (
      created_by = auth.uid()
      OR
      -- Developers can delete any review history
      EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'developer'
      )
    )
  );

-- ========================================
-- SECTION 4: CREATE HELPER FUNCTIONS
-- ========================================

-- Function to get review history for a customer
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

-- Function to add review history entry
CREATE OR REPLACE FUNCTION add_review_history_entry(
  customer_uuid UUID,
  review_date_param TIMESTAMP WITH TIME ZONE,
  review_remarks_param TEXT DEFAULT NULL,
  next_review_date_param TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  review_status_param VARCHAR(50) DEFAULT 'completed',
  review_type_param VARCHAR(50) DEFAULT 'regular',
  review_score_param INTEGER DEFAULT NULL,
  action_items_param TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_review_id UUID;
BEGIN
  INSERT INTO public.review_history (
    customer_id,
    review_date,
    review_remarks,
    next_review_date,
    review_status,
    review_type,
    review_score,
    action_items,
    created_by
  ) VALUES (
    customer_uuid,
    review_date_param,
    review_remarks_param,
    next_review_date_param,
    review_status_param,
    review_type_param,
    review_score_param,
    action_items_param,
    auth.uid()
  ) RETURNING id INTO new_review_id;
  
  RETURN new_review_id;
END;
$$;

-- ========================================
-- SECTION 5: GRANT PERMISSIONS
-- ========================================

-- Grant permissions to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_history TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_review_history(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION add_review_history_entry(UUID, TIMESTAMP WITH TIME ZONE, TEXT, TIMESTAMP WITH TIME ZONE, VARCHAR(50), VARCHAR(50), INTEGER, TEXT) TO authenticated;

-- ========================================
-- SECTION 6: CREATE TRIGGER FOR UPDATED_AT
-- ========================================

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_review_history_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_review_history_updated_at
  BEFORE UPDATE ON public.review_history
  FOR EACH ROW
  EXECUTE FUNCTION update_review_history_updated_at();

-- ========================================
-- VERIFICATION
-- ========================================

-- Verify table was created successfully
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'review_history' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Verify functions were created successfully
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines 
WHERE routine_name IN ('get_customer_review_history', 'add_review_history_entry')
AND routine_schema = 'public';

-- Log completion
SELECT 'Review history table and functions created successfully!' as status;
