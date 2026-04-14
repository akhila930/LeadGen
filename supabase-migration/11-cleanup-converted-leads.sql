-- Cleanup Converted Leads
-- This migration handles the current situation where leads have been converted but not deleted

-- Step 1: Identify leads that have been converted (have corresponding customers)
-- Step 2: Delete these leads safely
-- Step 3: Update the conversion function to handle duplicates

-- First, let's see what we're dealing with
DO $$
DECLARE
    converted_count INTEGER;
    lead_with_customer_count INTEGER;
BEGIN
    -- Count leads with status 'converted'
    SELECT COUNT(*) INTO converted_count 
    FROM public.leads 
    WHERE status = 'converted';
    
    -- Count leads that have corresponding customers
    SELECT COUNT(*) INTO lead_with_customer_count
    FROM public.leads l
    WHERE EXISTS (
        SELECT 1 FROM public.customers c 
        WHERE c.lead_id = l.id
    );
    
    RAISE NOTICE 'Found % leads with status converted', converted_count;
    RAISE NOTICE 'Found % leads that have corresponding customers', lead_with_customer_count;
END $$;

-- Step 1: Delete leads that have been converted (have corresponding customers)
-- This is safe because the customer record preserves all the important data
DELETE FROM public.leads 
WHERE id IN (
    SELECT l.id 
    FROM public.leads l
    INNER JOIN public.customers c ON c.lead_id = l.id
);

-- Step 2: Also delete any leads with status 'converted' (just in case)
DELETE FROM public.leads WHERE status = 'converted';

-- Step 3: Update the conversion function to handle edge cases
DROP FUNCTION IF EXISTS convert_lead_to_customer(UUID, JSONB, service_type[]);

CREATE OR REPLACE FUNCTION convert_lead_to_customer(
  lead_id UUID,
  customer_data JSONB,
  service_types service_type[]
)
RETURNS UUID AS $$
DECLARE
  new_customer_id UUID;
  existing_customer_id UUID;
  lead_record RECORD;
  service_type service_type;
BEGIN
  -- Check if this lead has already been converted
  SELECT id INTO existing_customer_id 
  FROM public.customers 
  WHERE lead_id = lead_id 
  LIMIT 1;
  
  -- If already converted, return the existing customer ID
  IF existing_customer_id IS NOT NULL THEN
    RAISE NOTICE 'Lead % already converted to customer %', lead_id, existing_customer_id;
    RETURN existing_customer_id;
  END IF;
  
  -- Get lead information
  SELECT * INTO lead_record FROM public.leads WHERE id = lead_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lead not found';
  END IF;
  
  -- Create customer record
  INSERT INTO public.customers (
    name, email, mobile, city, status, assigned_to, created_by,
    start_date, lead_id, payment_type, payment_status, total_investment,
    next_renewal, next_review, review_remarks, batch_no, dob,
    address, company, engagement_flags
  ) VALUES (
    COALESCE(customer_data->>'name', lead_record.name),
    COALESCE(customer_data->>'email', lead_record.email),
    COALESCE(customer_data->>'mobile', lead_record.mobile),
    COALESCE(customer_data->>'city', lead_record.city),
    COALESCE(customer_data->>'status', 'active'),
    COALESCE((customer_data->>'assigned_to')::UUID, lead_record.assigned_to),
    auth.uid(),
    COALESCE((customer_data->>'start_date')::TIMESTAMP WITH TIME ZONE, NOW()),
    lead_id,
    customer_data->>'payment_type',
    customer_data->>'payment_status',
    COALESCE((customer_data->>'aum')::NUMERIC, lead_record.total_investment),
    (customer_data->>'next_renewal')::TIMESTAMP WITH TIME ZONE,
    (customer_data->>'next_review')::TIMESTAMP WITH TIME ZONE,
    customer_data->>'review_remarks',
    customer_data->>'batch_no',
    (customer_data->>'dob')::TIMESTAMP WITH TIME ZONE,
    customer_data->>'address',
    COALESCE(customer_data->>'company', lead_record.company),
    COALESCE(customer_data->'engagement_flags', '{"welcomeEmail": false, "community": false, "calls": false}'::jsonb)
  ) RETURNING id INTO new_customer_id;
  
  -- Add service types
  FOREACH service_type IN ARRAY service_types
  LOOP
    INSERT INTO public.customer_service_types (customer_id, service_type)
    VALUES (new_customer_id, service_type);
  END LOOP;
  
  -- Delete the lead since it's now a customer
  DELETE FROM public.leads WHERE id = lead_id;
  
  RETURN new_customer_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment explaining the function
COMMENT ON FUNCTION convert_lead_to_customer(UUID, JSONB, service_type[]) IS 
'Converts a lead to a customer. Handles duplicate conversions by returning existing customer ID. Deletes the lead after successful conversion.';

-- Final verification
DO $$
DECLARE
    remaining_converted INTEGER;
    remaining_with_customers INTEGER;
BEGIN
    -- Count remaining leads with status 'converted'
    SELECT COUNT(*) INTO remaining_converted 
    FROM public.leads 
    WHERE status = 'converted';
    
    -- Count remaining leads that have corresponding customers
    SELECT COUNT(*) INTO remaining_with_customers
    FROM public.leads l
    WHERE EXISTS (
        SELECT 1 FROM public.customers c 
        WHERE c.lead_id = l.id
    );
    
    RAISE NOTICE 'After cleanup: % leads with status converted', remaining_converted;
    RAISE NOTICE 'After cleanup: % leads that have corresponding customers', remaining_with_customers;
    
    IF remaining_converted = 0 AND remaining_with_customers = 0 THEN
        RAISE NOTICE 'SUCCESS: All converted leads have been cleaned up!';
    ELSE
        RAISE WARNING 'Some converted leads may still exist';
    END IF;
END $$;
