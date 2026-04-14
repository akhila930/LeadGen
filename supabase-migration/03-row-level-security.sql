-- Row Level Security (RLS) Policies for Supabase CRM
-- Run this after the schema creation

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.renewal_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_service_types ENABLE ROW LEVEL SECURITY;

-- Helper function to get user role
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS user_role AS $$
BEGIN
  RETURN (SELECT role FROM public.users WHERE id = user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is admin of another user
CREATE OR REPLACE FUNCTION is_admin_of_user(admin_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = user_id AND created_by_admin_id = admin_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get subordinate user IDs
CREATE OR REPLACE FUNCTION get_subordinate_ids(admin_id UUID)
RETURNS UUID[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT id FROM public.users 
    WHERE created_by_admin_id = admin_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Users table policies
CREATE POLICY "Users can view their own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Developers can view all users" ON public.users
  FOR SELECT USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Admins can view their subordinates" ON public.users
  FOR SELECT USING (
    get_user_role(auth.uid()) = 'admin' AND 
    (auth.uid() = id OR created_by_admin_id = auth.uid())
  );

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Developers can update any user" ON public.users
  FOR UPDATE USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Admins can update their subordinates" ON public.users
  FOR UPDATE USING (
    get_user_role(auth.uid()) = 'admin' AND created_by_admin_id = auth.uid()
  );

CREATE POLICY "Developers can create users" ON public.users
  FOR INSERT WITH CHECK (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Admins can create employees" ON public.users
  FOR INSERT WITH CHECK (
    get_user_role(auth.uid()) = 'admin' AND 
    role IN ('employee', 'relationship_manager', 'operations_executive', 'accountant', 'senior_sales_manager', 'junior_sales_manager', 'manager', 'executive')
  );

-- Leads table policies
CREATE POLICY "Developers can access all leads" ON public.leads
  FOR ALL USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Users can view assigned/created leads" ON public.leads
  FOR SELECT USING (
    assigned_to = auth.uid() OR 
    created_by = auth.uid() OR
    (get_user_role(auth.uid()) = 'admin' AND 
     (assigned_to = ANY(get_subordinate_ids(auth.uid())) OR 
      created_by = ANY(get_subordinate_ids(auth.uid()))))
  );

CREATE POLICY "Users can create leads" ON public.leads
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update assigned/created leads" ON public.leads
  FOR UPDATE USING (
    assigned_to = auth.uid() OR 
    created_by = auth.uid() OR
    (get_user_role(auth.uid()) = 'admin' AND 
     (assigned_to = ANY(get_subordinate_ids(auth.uid())) OR 
      created_by = ANY(get_subordinate_ids(auth.uid()))))
  );

CREATE POLICY "Users can delete their created leads" ON public.leads
  FOR DELETE USING (
    created_by = auth.uid() OR
    get_user_role(auth.uid()) = 'developer' OR
    (get_user_role(auth.uid()) = 'admin' AND 
     created_by = ANY(get_subordinate_ids(auth.uid())))
  );

-- Customers table policies
CREATE POLICY "Developers can access all customers" ON public.customers
  FOR ALL USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Users can view assigned/created customers" ON public.customers
  FOR SELECT USING (
    assigned_to = auth.uid() OR 
    created_by = auth.uid() OR
    (get_user_role(auth.uid()) = 'admin' AND 
     (assigned_to = ANY(get_subordinate_ids(auth.uid())) OR 
      created_by = ANY(get_subordinate_ids(auth.uid()))))
  );

CREATE POLICY "Users can create customers" ON public.customers
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update assigned/created customers" ON public.customers
  FOR UPDATE USING (
    assigned_to = auth.uid() OR 
    created_by = auth.uid() OR
    (get_user_role(auth.uid()) = 'admin' AND 
     (assigned_to = ANY(get_subordinate_ids(auth.uid())) OR 
      created_by = ANY(get_subordinate_ids(auth.uid()))))
  );

CREATE POLICY "Users can delete their created customers" ON public.customers
  FOR DELETE USING (
    created_by = auth.uid() OR
    get_user_role(auth.uid()) = 'developer' OR
    (get_user_role(auth.uid()) = 'admin' AND 
     created_by = ANY(get_subordinate_ids(auth.uid())))
  );

-- Follow-ups table policies
CREATE POLICY "Developers can access all follow-ups" ON public.follow_ups
  FOR ALL USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Users can view their follow-ups" ON public.follow_ups
  FOR SELECT USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.leads l 
      WHERE l.id = follow_ups.lead_id AND (l.assigned_to = auth.uid() OR l.created_by = auth.uid())
    ) OR
    EXISTS (
      SELECT 1 FROM public.customers c 
      WHERE c.id = follow_ups.customer_id AND (c.assigned_to = auth.uid() OR c.created_by = auth.uid())
    ) OR
    (get_user_role(auth.uid()) = 'admin' AND 
     (created_by = ANY(get_subordinate_ids(auth.uid())) OR
      EXISTS (
        SELECT 1 FROM public.leads l 
        WHERE l.id = follow_ups.lead_id AND 
        (l.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR l.created_by = ANY(get_subordinate_ids(auth.uid())))
      ) OR
      EXISTS (
        SELECT 1 FROM public.customers c 
        WHERE c.id = follow_ups.customer_id AND 
        (c.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR c.created_by = ANY(get_subordinate_ids(auth.uid())))
      )))
  );

CREATE POLICY "Users can create follow-ups" ON public.follow_ups
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their follow-ups" ON public.follow_ups
  FOR UPDATE USING (created_by = auth.uid());

CREATE POLICY "Users can delete their follow-ups" ON public.follow_ups
  FOR DELETE USING (
    created_by = auth.uid() OR
    get_user_role(auth.uid()) = 'developer'
  );

-- Communication records policies
CREATE POLICY "Developers can access all communication records" ON public.communication_records
  FOR ALL USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Users can view their communication records" ON public.communication_records
  FOR SELECT USING (
    created_by = auth.uid() OR
    made_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.leads l
      WHERE l.id = communication_records.lead_id AND (l.assigned_to = auth.uid() OR l.created_by = auth.uid())
    ) OR
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = communication_records.customer_id AND (c.assigned_to = auth.uid() OR c.created_by = auth.uid())
    ) OR
    (get_user_role(auth.uid()) = 'admin' AND
     (created_by = ANY(get_subordinate_ids(auth.uid())) OR
      made_by = ANY(get_subordinate_ids(auth.uid())) OR
      EXISTS (
        SELECT 1 FROM public.leads l
        WHERE l.id = communication_records.lead_id AND
        (l.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR l.created_by = ANY(get_subordinate_ids(auth.uid())))
      ) OR
      EXISTS (
        SELECT 1 FROM public.customers c
        WHERE c.id = communication_records.customer_id AND
        (c.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR c.created_by = ANY(get_subordinate_ids(auth.uid())))
      )))
  );

CREATE POLICY "Users can create communication records" ON public.communication_records
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their communication records" ON public.communication_records
  FOR UPDATE USING (created_by = auth.uid() OR made_by = auth.uid());

CREATE POLICY "Users can delete their communication records" ON public.communication_records
  FOR DELETE USING (
    created_by = auth.uid() OR
    get_user_role(auth.uid()) = 'developer'
  );

-- Renewal history policies
CREATE POLICY "Developers can access all renewal history" ON public.renewal_history
  FOR ALL USING (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "Users can view renewal history for their customers" ON public.renewal_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = renewal_history.customer_id AND (c.assigned_to = auth.uid() OR c.created_by = auth.uid())
    ) OR
    (get_user_role(auth.uid()) = 'admin' AND
     EXISTS (
       SELECT 1 FROM public.customers c
       WHERE c.id = renewal_history.customer_id AND
       (c.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR c.created_by = ANY(get_subordinate_ids(auth.uid())))
     ))
  );

CREATE POLICY "Users can create renewal history" ON public.renewal_history
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND (c.assigned_to = auth.uid() OR c.created_by = auth.uid())
    )
  );

CREATE POLICY "Users can update renewal history" ON public.renewal_history
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND (c.assigned_to = auth.uid() OR c.created_by = auth.uid())
    )
  );

-- Google tokens policies
CREATE POLICY "Users can access their own Google tokens" ON public.google_tokens
  FOR ALL USING (user_id = auth.uid());

-- Service type junction table policies
CREATE POLICY "Users can view lead service types for accessible leads" ON public.lead_service_types
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.leads l
      WHERE l.id = lead_id AND
      (l.assigned_to = auth.uid() OR l.created_by = auth.uid() OR get_user_role(auth.uid()) = 'developer' OR
       (get_user_role(auth.uid()) = 'admin' AND
        (l.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR l.created_by = ANY(get_subordinate_ids(auth.uid())))))
    )
  );

CREATE POLICY "Users can manage lead service types for accessible leads" ON public.lead_service_types
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.leads l
      WHERE l.id = lead_id AND
      (l.assigned_to = auth.uid() OR l.created_by = auth.uid() OR get_user_role(auth.uid()) = 'developer' OR
       (get_user_role(auth.uid()) = 'admin' AND
        (l.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR l.created_by = ANY(get_subordinate_ids(auth.uid())))))
    )
  );

CREATE POLICY "Users can view customer service types for accessible customers" ON public.customer_service_types
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND
      (c.assigned_to = auth.uid() OR c.created_by = auth.uid() OR get_user_role(auth.uid()) = 'developer' OR
       (get_user_role(auth.uid()) = 'admin' AND
        (c.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR c.created_by = ANY(get_subordinate_ids(auth.uid())))))
    )
  );

CREATE POLICY "Users can manage customer service types for accessible customers" ON public.customer_service_types
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND
      (c.assigned_to = auth.uid() OR c.created_by = auth.uid() OR get_user_role(auth.uid()) = 'developer' OR
       (get_user_role(auth.uid()) = 'admin' AND
        (c.assigned_to = ANY(get_subordinate_ids(auth.uid())) OR c.created_by = ANY(get_subordinate_ids(auth.uid())))))
    )
  );

-- Service types table (read-only for all authenticated users)
CREATE POLICY "All users can view service types" ON public.service_types
  FOR SELECT USING (auth.role() = 'authenticated');
