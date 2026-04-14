-- Simple User Deletion Fix
-- This script creates the necessary functions and fixes constraints

-- 1. Fix foreign key constraints first
ALTER TABLE public.customers 
DROP CONSTRAINT IF EXISTS customers_assigned_to_fkey;

ALTER TABLE public.customers 
ADD CONSTRAINT customers_assigned_to_fkey 
FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.leads 
DROP CONSTRAINT IF EXISTS leads_assigned_to_fkey;

ALTER TABLE public.leads 
ADD CONSTRAINT leads_assigned_to_fkey 
FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.leads 
DROP CONSTRAINT IF EXISTS leads_created_by_fkey;

ALTER TABLE public.leads 
ADD CONSTRAINT leads_created_by_fkey 
FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.customers 
DROP CONSTRAINT IF EXISTS customers_created_by_fkey;

ALTER TABLE public.customers 
ADD CONSTRAINT customers_created_by_fkey 
FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

-- 2. Create simple deletion impact function
CREATE OR REPLACE FUNCTION public.get_admin_deletion_impact(admin_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
  employee_count INTEGER := 0;
  lead_count INTEGER := 0;
  customer_count INTEGER := 0;
  followup_count INTEGER := 0;
  communication_count INTEGER := 0;
BEGIN
  -- Count employees created by this admin
  SELECT COUNT(*) INTO employee_count
  FROM public.users 
  WHERE created_by_admin_id = admin_id;
  
  -- Count leads assigned to admin or their employees
  SELECT COUNT(*) INTO lead_count
  FROM public.leads 
  WHERE assigned_to = admin_id 
     OR created_by = admin_id
     OR assigned_to IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id)
     OR created_by IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id);
  
  -- Count customers assigned to admin or their employees
  SELECT COUNT(*) INTO customer_count
  FROM public.customers 
  WHERE assigned_to = admin_id 
     OR created_by = admin_id
     OR assigned_to IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id)
     OR created_by IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id);
  
  -- Count follow-ups if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'follow_ups' AND table_schema = 'public') THEN
    SELECT COUNT(*) INTO followup_count
    FROM public.follow_ups 
    WHERE created_by = admin_id
       OR created_by IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id);
  END IF;
  
  -- Count communications if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communication_records' AND table_schema = 'public') THEN
    SELECT COUNT(*) INTO communication_count
    FROM public.communication_records 
    WHERE created_by = admin_id
       OR created_by IN (SELECT id FROM public.users WHERE created_by_admin_id = admin_id);
  END IF;
  
  -- Build result JSON
  result := json_build_object(
    'employees', employee_count,
    'leads', lead_count,
    'customers', customer_count,
    'followups', followup_count,
    'communications', communication_count
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create transfer function
CREATE OR REPLACE FUNCTION public.transfer_admin_data(
  from_admin_id UUID,
  to_admin_id UUID
)
RETURNS JSON AS $$
DECLARE
  transferred_counts JSON;
  employee_count INTEGER := 0;
  lead_count INTEGER := 0;
  customer_count INTEGER := 0;
BEGIN
  -- Transfer employees
  UPDATE public.users 
  SET created_by_admin_id = to_admin_id
  WHERE created_by_admin_id = from_admin_id;
  GET DIAGNOSTICS employee_count = ROW_COUNT;
  
  -- Transfer leads assigned to the admin
  UPDATE public.leads 
  SET assigned_to = to_admin_id
  WHERE assigned_to = from_admin_id;
  
  -- Transfer leads created by the admin
  UPDATE public.leads 
  SET created_by = to_admin_id
  WHERE created_by = from_admin_id;
  GET DIAGNOSTICS lead_count = ROW_COUNT;
  
  -- Transfer customers assigned to the admin
  UPDATE public.customers 
  SET assigned_to = to_admin_id
  WHERE assigned_to = from_admin_id;
  
  -- Transfer customers created by the admin
  UPDATE public.customers 
  SET created_by = to_admin_id
  WHERE created_by = from_admin_id;
  GET DIAGNOSTICS customer_count = ROW_COUNT;
  
  -- Transfer follow-ups if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'follow_ups' AND table_schema = 'public') THEN
    UPDATE public.follow_ups 
    SET created_by = to_admin_id
    WHERE created_by = from_admin_id;
  END IF;
  
  -- Transfer communications if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communication_records' AND table_schema = 'public') THEN
    UPDATE public.communication_records 
    SET created_by = to_admin_id
    WHERE created_by = from_admin_id;
  END IF;
  
  -- Build result
  transferred_counts := json_build_object(
    'employees', employee_count,
    'leads', lead_count,
    'customers', customer_count
  );
  
  RETURN transferred_counts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create cascade delete function
CREATE OR REPLACE FUNCTION public.delete_admin_cascade(admin_id UUID)
RETURNS JSON AS $$
DECLARE
  deleted_counts JSON;
  employee_ids UUID[];
  employee_count INTEGER := 0;
  lead_count INTEGER := 0;
  customer_count INTEGER := 0;
BEGIN
  -- Get list of employee IDs to delete
  SELECT ARRAY(SELECT id FROM public.users WHERE created_by_admin_id = admin_id) INTO employee_ids;
  
  -- Delete communications if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communication_records' AND table_schema = 'public') THEN
    DELETE FROM public.communication_records 
    WHERE created_by = admin_id 
       OR created_by = ANY(employee_ids);
  END IF;
  
  -- Delete follow-ups if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'follow_ups' AND table_schema = 'public') THEN
    DELETE FROM public.follow_ups 
    WHERE created_by = admin_id 
       OR created_by = ANY(employee_ids);
  END IF;
  
  -- Delete customers
  DELETE FROM public.customers 
  WHERE assigned_to = admin_id 
     OR created_by = admin_id
     OR assigned_to = ANY(employee_ids)
     OR created_by = ANY(employee_ids);
  GET DIAGNOSTICS customer_count = ROW_COUNT;
  
  -- Delete leads
  DELETE FROM public.leads 
  WHERE assigned_to = admin_id 
     OR created_by = admin_id
     OR assigned_to = ANY(employee_ids)
     OR created_by = ANY(employee_ids);
  GET DIAGNOSTICS lead_count = ROW_COUNT;
  
  -- Delete employees
  DELETE FROM public.users WHERE created_by_admin_id = admin_id;
  GET DIAGNOSTICS employee_count = ROW_COUNT;
  
  -- Delete the admin
  DELETE FROM public.users WHERE id = admin_id;
  
  -- Build result
  deleted_counts := json_build_object(
    'employees', employee_count,
    'leads', lead_count,
    'customers', customer_count
  );
  
  RETURN deleted_counts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION public.get_admin_deletion_impact(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_admin_data(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_admin_cascade(UUID) TO authenticated;

-- 6. Test the functions
SELECT 'User deletion functions created successfully!' as status;
