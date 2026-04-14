-- DASHBOARD FUNCTIONS FOR SUPABASE - CORRECTED FOR JUNCTION TABLES
-- Run this in Supabase SQL Editor to add missing dashboard functions

-- 1. Drop existing functions first to avoid conflicts
DROP FUNCTION IF EXISTS public.get_service_type_distribution(uuid);
DROP FUNCTION IF EXISTS public.get_dashboard_stats(uuid);

SELECT 'Dropped existing functions...' as status;

-- 2. Create function to get service type distribution
-- This function accounts for the junction table structure
CREATE OR REPLACE FUNCTION public.get_service_type_distribution(user_id uuid)
RETURNS TABLE (
  service_type text,
  count bigint
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE sql
AS $$
  WITH user_profile AS (
    SELECT role, service_type_access, created_by_admin_id
    FROM public.users 
    WHERE id = user_id
  ),
  accessible_lead_service_types AS (
    SELECT lst.service_type
    FROM public.leads l
    JOIN public.lead_service_types lst ON l.id = lst.lead_id
    CROSS JOIN user_profile up
    WHERE 
      CASE 
        WHEN up.role = 'developer' THEN true
        WHEN up.role = 'admin' THEN (
          l.created_by = user_id OR 
          l.assigned_to = user_id OR
          EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = l.created_by 
            AND u.created_by_admin_id = user_id
          )
        )
        ELSE (l.assigned_to = user_id OR l.created_by = user_id)
      END
      AND lst.service_type::text = ANY(
        SELECT unnest(up.service_type_access::text[])
      )
  ),
  accessible_customer_service_types AS (
    SELECT cst.service_type
    FROM public.customers c
    JOIN public.customer_service_types cst ON c.id = cst.customer_id
    CROSS JOIN user_profile up
    WHERE 
      CASE 
        WHEN up.role = 'developer' THEN true
        WHEN up.role = 'admin' THEN (
          c.created_by = user_id OR 
          c.assigned_to = user_id OR
          EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = c.created_by 
            AND u.created_by_admin_id = user_id
          )
        )
        ELSE (c.assigned_to = user_id OR c.created_by = user_id)
      END
      AND cst.service_type::text = ANY(
        SELECT unnest(up.service_type_access::text[])
      )
  ),
  all_service_types AS (
    SELECT service_type FROM accessible_lead_service_types
    UNION ALL
    SELECT service_type FROM accessible_customer_service_types
  )
  SELECT 
    ast.service_type::text,
    COUNT(*)::bigint as count
  FROM all_service_types ast
  GROUP BY ast.service_type
  ORDER BY count DESC;
$$;

-- 3. Create function to get dashboard stats
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(user_id uuid)
RETURNS TABLE (
  total_leads bigint,
  total_customers bigint,
  pending_follow_ups bigint,
  this_month_conversions bigint
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE sql
AS $$
  WITH user_profile AS (
    SELECT role, service_type_access, created_by_admin_id
    FROM public.users 
    WHERE id = user_id
  ),
  accessible_leads AS (
    SELECT l.*
    FROM public.leads l
    CROSS JOIN user_profile up
    WHERE 
      CASE 
        WHEN up.role = 'developer' THEN true
        WHEN up.role = 'admin' THEN (
          l.created_by = user_id OR 
          l.assigned_to = user_id OR
          EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = l.created_by 
            AND u.created_by_admin_id = user_id
          )
        )
        ELSE (l.assigned_to = user_id OR l.created_by = user_id)
      END
      AND EXISTS (
        SELECT 1 FROM public.lead_service_types lst 
        WHERE lst.lead_id = l.id 
        AND lst.service_type::text = ANY(
          SELECT unnest(up.service_type_access::text[])
        )
      )
  ),
  accessible_customers AS (
    SELECT c.*
    FROM public.customers c
    CROSS JOIN user_profile up
    WHERE 
      CASE 
        WHEN up.role = 'developer' THEN true
        WHEN up.role = 'admin' THEN (
          c.created_by = user_id OR 
          c.assigned_to = user_id OR
          EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = c.created_by 
            AND u.created_by_admin_id = user_id
          )
        )
        ELSE (c.assigned_to = user_id OR c.created_by = user_id)
      END
      AND EXISTS (
        SELECT 1 FROM public.customer_service_types cst 
        WHERE cst.customer_id = c.id 
        AND cst.service_type::text = ANY(
          SELECT unnest(up.service_type_access::text[])
        )
      )
  ),
  accessible_follow_ups AS (
    SELECT f.*
    FROM public.follow_ups f
    CROSS JOIN user_profile up
    WHERE 
      CASE 
        WHEN up.role = 'developer' THEN true
        WHEN up.role = 'admin' THEN (
          f.created_by = user_id OR 
          EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = f.created_by 
            AND u.created_by_admin_id = user_id
          )
        )
        ELSE f.created_by = user_id
      END
  )
  SELECT 
    (SELECT COUNT(*)::bigint FROM accessible_leads) as total_leads,
    (SELECT COUNT(*)::bigint FROM accessible_customers) as total_customers,
    (SELECT COUNT(*)::bigint FROM accessible_follow_ups WHERE next_call_date >= CURRENT_DATE) as pending_follow_ups,
    (SELECT COUNT(*)::bigint FROM accessible_customers WHERE created_at >= date_trunc('month', CURRENT_DATE)) as this_month_conversions;
$$;

-- 4. Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_service_type_distribution(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(uuid) TO authenticated;

-- 5. Verify functions were created
SELECT 'Dashboard functions created successfully!' as status;

-- 6. Test the functions (optional)
SELECT 'Testing functions...' as test_status;

-- Show available functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN ('get_service_type_distribution', 'get_dashboard_stats')
ORDER BY routine_name;
