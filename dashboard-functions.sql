-- DASHBOARD FUNCTIONS FOR SUPABASE
-- Run this in Supabase SQL Editor to add missing dashboard functions

-- 1. Create function to get service type distribution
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
  accessible_leads AS (
    SELECT service_type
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
      AND l.service_type = ANY(up.service_type_access)
  ),
  accessible_customers AS (
    SELECT service_type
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
      AND c.service_type = ANY(up.service_type_access)
  ),
  all_records AS (
    SELECT service_type FROM accessible_leads
    UNION ALL
    SELECT service_type FROM accessible_customers
  )
  SELECT 
    ar.service_type::text,
    COUNT(*)::bigint as count
  FROM all_records ar
  GROUP BY ar.service_type
  ORDER BY count DESC;
$$;

-- 2. Create function to get dashboard stats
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
    SELECT *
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
      AND l.service_type = ANY(up.service_type_access)
  ),
  accessible_customers AS (
    SELECT *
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
      AND c.service_type = ANY(up.service_type_access)
  ),
  accessible_follow_ups AS (
    SELECT *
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
    (SELECT COUNT(*)::bigint FROM accessible_follow_ups WHERE next_call_date >= CURRENT_DATE AND status = 'pending') as pending_follow_ups,
    (SELECT COUNT(*)::bigint FROM accessible_customers WHERE created_at >= date_trunc('month', CURRENT_DATE)) as this_month_conversions;
$$;

-- 3. Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_service_type_distribution(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(uuid) TO authenticated;

-- 4. Verify functions were created
SELECT 'Dashboard functions created successfully!' as status;

-- 5. Test the functions (optional)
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
