-- Database Functions for Supabase CRM
-- Run this after RLS policies

-- Function to create a user profile when a new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, permissions)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    'employee',
    '{
      "leads": {
        "view": "own",
        "create": true,
        "edit": "own",
        "delete": "own",
        "assign": false,
        "convert": true,
        "import": false
      },
      "customers": {
        "view": "own",
        "create": true,
        "edit": "own",
        "delete": "own",
        "assign": false,
        "import": false
      },
      "communications": {
        "view": "own",
        "create": true,
        "edit": "own",
        "delete": "own"
      },
      "followUps": {
        "view": "assigned",
        "create": true,
        "edit": "created",
        "delete": "created"
      },
      "users": {
        "view": "none",
        "create": false,
        "edit": "none",
        "delete": false
      },
      "renewals": {
        "view": "assigned",
        "manage": "assigned"
      },
      "serviceTypes": ["training"]
    }'::jsonb
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create user profile
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to get dashboard statistics
CREATE OR REPLACE FUNCTION get_dashboard_stats(user_id UUID)
RETURNS JSON AS $$
DECLARE
  user_role user_role;
  subordinate_ids UUID[];
  lead_count INTEGER;
  customer_count INTEGER;
  follow_up_count INTEGER;
  upcoming_renewals INTEGER;
  result JSON;
BEGIN
  -- Get user role
  SELECT role INTO user_role FROM public.users WHERE id = user_id;
  
  -- Get subordinate IDs for admins
  IF user_role = 'admin' THEN
    subordinate_ids := get_subordinate_ids(user_id);
  END IF;
  
  -- Count leads based on role
  IF user_role = 'developer' THEN
    SELECT COUNT(*) INTO lead_count FROM public.leads;
  ELSIF user_role = 'admin' THEN
    SELECT COUNT(*) INTO lead_count 
    FROM public.leads 
    WHERE assigned_to = user_id OR created_by = user_id 
       OR assigned_to = ANY(subordinate_ids) OR created_by = ANY(subordinate_ids);
  ELSE
    SELECT COUNT(*) INTO lead_count 
    FROM public.leads 
    WHERE assigned_to = user_id OR created_by = user_id;
  END IF;
  
  -- Count customers based on role
  IF user_role = 'developer' THEN
    SELECT COUNT(*) INTO customer_count FROM public.customers;
  ELSIF user_role = 'admin' THEN
    SELECT COUNT(*) INTO customer_count 
    FROM public.customers 
    WHERE assigned_to = user_id OR created_by = user_id 
       OR assigned_to = ANY(subordinate_ids) OR created_by = ANY(subordinate_ids);
  ELSE
    SELECT COUNT(*) INTO customer_count 
    FROM public.customers 
    WHERE assigned_to = user_id OR created_by = user_id;
  END IF;
  
  -- Count pending follow-ups
  IF user_role = 'developer' THEN
    SELECT COUNT(*) INTO follow_up_count 
    FROM public.follow_ups 
    WHERE is_completed = false AND date <= NOW();
  ELSIF user_role = 'admin' THEN
    SELECT COUNT(*) INTO follow_up_count 
    FROM public.follow_ups f
    WHERE is_completed = false AND date <= NOW()
      AND (f.created_by = user_id OR f.created_by = ANY(subordinate_ids)
           OR EXISTS (SELECT 1 FROM public.leads l WHERE l.id = f.lead_id AND (l.assigned_to = user_id OR l.assigned_to = ANY(subordinate_ids)))
           OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = f.customer_id AND (c.assigned_to = user_id OR c.assigned_to = ANY(subordinate_ids))));
  ELSE
    SELECT COUNT(*) INTO follow_up_count 
    FROM public.follow_ups f
    WHERE is_completed = false AND date <= NOW()
      AND (f.created_by = user_id
           OR EXISTS (SELECT 1 FROM public.leads l WHERE l.id = f.lead_id AND l.assigned_to = user_id)
           OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = f.customer_id AND c.assigned_to = user_id));
  END IF;
  
  -- Count upcoming renewals (next 30 days)
  IF user_role = 'developer' THEN
    SELECT COUNT(*) INTO upcoming_renewals 
    FROM public.customers 
    WHERE next_renewal BETWEEN NOW() AND NOW() + INTERVAL '30 days';
  ELSIF user_role = 'admin' THEN
    SELECT COUNT(*) INTO upcoming_renewals 
    FROM public.customers 
    WHERE next_renewal BETWEEN NOW() AND NOW() + INTERVAL '30 days'
      AND (assigned_to = user_id OR created_by = user_id 
           OR assigned_to = ANY(subordinate_ids) OR created_by = ANY(subordinate_ids));
  ELSE
    SELECT COUNT(*) INTO upcoming_renewals 
    FROM public.customers 
    WHERE next_renewal BETWEEN NOW() AND NOW() + INTERVAL '30 days'
      AND (assigned_to = user_id OR created_by = user_id);
  END IF;
  
  -- Build result JSON
  result := json_build_object(
    'leads', lead_count,
    'customers', customer_count,
    'pendingFollowUps', follow_up_count,
    'upcomingRenewals', upcoming_renewals
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get service type distribution
CREATE OR REPLACE FUNCTION get_service_type_distribution(user_id UUID)
RETURNS JSON AS $$
DECLARE
  user_role user_role;
  subordinate_ids UUID[];
  result JSON;
BEGIN
  -- Get user role
  SELECT role INTO user_role FROM public.users WHERE id = user_id;
  
  -- Get subordinate IDs for admins
  IF user_role = 'admin' THEN
    subordinate_ids := get_subordinate_ids(user_id);
  END IF;
  
  -- Get service type distribution based on role
  IF user_role = 'developer' THEN
    SELECT json_agg(
      json_build_object(
        'service_type', lst.service_type,
        'count', lst.count
      )
    ) INTO result
    FROM (
      SELECT lst.service_type, COUNT(*) as count
      FROM public.lead_service_types lst
      JOIN public.leads l ON l.id = lst.lead_id
      GROUP BY lst.service_type
      UNION ALL
      SELECT cst.service_type, COUNT(*) as count
      FROM public.customer_service_types cst
      JOIN public.customers c ON c.id = cst.customer_id
      GROUP BY cst.service_type
    ) lst;
  ELSIF user_role = 'admin' THEN
    SELECT json_agg(
      json_build_object(
        'service_type', lst.service_type,
        'count', lst.count
      )
    ) INTO result
    FROM (
      SELECT lst.service_type, COUNT(*) as count
      FROM public.lead_service_types lst
      JOIN public.leads l ON l.id = lst.lead_id
      WHERE l.assigned_to = user_id OR l.created_by = user_id 
         OR l.assigned_to = ANY(subordinate_ids) OR l.created_by = ANY(subordinate_ids)
      GROUP BY lst.service_type
      UNION ALL
      SELECT cst.service_type, COUNT(*) as count
      FROM public.customer_service_types cst
      JOIN public.customers c ON c.id = cst.customer_id
      WHERE c.assigned_to = user_id OR c.created_by = user_id 
         OR c.assigned_to = ANY(subordinate_ids) OR c.created_by = ANY(subordinate_ids)
      GROUP BY cst.service_type
    ) lst;
  ELSE
    SELECT json_agg(
      json_build_object(
        'service_type', lst.service_type,
        'count', lst.count
      )
    ) INTO result
    FROM (
      SELECT lst.service_type, COUNT(*) as count
      FROM public.lead_service_types lst
      JOIN public.leads l ON l.id = lst.lead_id
      WHERE l.assigned_to = user_id OR l.created_by = user_id
      GROUP BY lst.service_type
      UNION ALL
      SELECT cst.service_type, COUNT(*) as count
      FROM public.customer_service_types cst
      JOIN public.customers c ON c.id = cst.customer_id
      WHERE c.assigned_to = user_id OR c.created_by = user_id
      GROUP BY cst.service_type
    ) lst;
  END IF;
  
  RETURN COALESCE(result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to convert lead to customer
CREATE OR REPLACE FUNCTION convert_lead_to_customer(
  lead_id UUID,
  customer_data JSONB,
  service_types service_type[]
)
RETURNS UUID AS $$
DECLARE
  new_customer_id UUID;
  lead_record RECORD;
  service_type service_type;
BEGIN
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
    COALESCE((customer_data->>'total_investment')::NUMERIC, lead_record.total_investment),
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
