-- Transfer Communication Records on Lead Conversion
-- This migration updates the convert_lead_to_customer function to transfer all communication records
-- from the lead to the customer before deleting the lead, preserving the complete communication history

-- Drop the existing function
DROP FUNCTION IF EXISTS convert_lead_to_customer(UUID, JSONB, service_type[]);

-- Recreate the function with communication transfer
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
  communication_count INTEGER;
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
  
  -- TRANSFER COMMUNICATION RECORDS: Update all communication records from lead to customer
  UPDATE public.communication_records 
  SET 
    customer_id = new_customer_id,
    lead_id = NULL
  WHERE lead_id = lead_id;
  
  -- Get count of transferred communications for logging
  GET DIAGNOSTICS communication_count = ROW_COUNT;
  RAISE NOTICE 'Transferred % communication records from lead % to customer %', communication_count, lead_id, new_customer_id;
  
  -- Delete the lead since it's now a customer (communication records have been transferred)
  DELETE FROM public.leads WHERE id = lead_id;

  RETURN new_customer_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment explaining the change
COMMENT ON FUNCTION convert_lead_to_customer(UUID, JSONB, service_type[]) IS 
'Converts a lead to a customer by creating a customer record, transferring all communication records from lead to customer, and then deleting the original lead to preserve complete communication history';
