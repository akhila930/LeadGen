-- Sample Data for Supabase CRM
-- Run this after all other SQL files

-- Insert a developer user (you'll need to sign up first, then update this with your actual auth.users id)
-- Replace 'YOUR_AUTH_USER_ID_HERE' with your actual Supabase auth user ID after signing up

-- Sample developer user (update the ID after you create your account)
INSERT INTO public.users (
  id, 
  name, 
  email, 
  role, 
  position,
  permissions,
  service_type_access
) VALUES (
  '00000000-0000-0000-0000-000000000000', -- Replace with your actual auth user ID
  'System Developer',
  'developer@example.com', -- Replace with your actual email
  'developer',
  'System Developer',
  '{
    "leads": {
      "view": "all",
      "create": true,
      "edit": "all",
      "delete": "all",
      "assign": true,
      "convert": true,
      "import": true
    },
    "customers": {
      "view": "all",
      "create": true,
      "edit": "all",
      "delete": "all",
      "assign": true,
      "import": true
    },
    "communications": {
      "view": "all",
      "create": true,
      "edit": "all",
      "delete": "all"
    },
    "followUps": {
      "view": "all",
      "create": true,
      "edit": "all",
      "delete": "all"
    },
    "users": {
      "view": "all",
      "create": true,
      "edit": "all",
      "delete": true
    },
    "renewals": {
      "view": "all",
      "manage": "all"
    },
    "serviceTypes": ["training", "wealth", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"]
  }'::jsonb,
  ARRAY['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others']::service_type[]
);

-- Sample admin user
INSERT INTO public.users (
  id,
  name,
  email,
  role,
  position,
  created_by_admin_id,
  employee_creation_limit,
  permissions,
  service_type_access
) VALUES (
  uuid_generate_v4(),
  'Admin User',
  'admin@example.com',
  'admin',
  'Branch Manager',
  '00000000-0000-0000-0000-000000000000', -- Replace with developer ID
  10,
  '{
    "leads": {
      "view": "subordinates",
      "create": true,
      "edit": "subordinates",
      "delete": "subordinates",
      "assign": true,
      "convert": true,
      "import": true
    },
    "customers": {
      "view": "subordinates",
      "create": true,
      "edit": "subordinates",
      "delete": "subordinates",
      "assign": true,
      "import": true
    },
    "communications": {
      "view": "subordinates",
      "create": true,
      "edit": "subordinates",
      "delete": "subordinates"
    },
    "followUps": {
      "view": "subordinates",
      "create": true,
      "edit": "subordinates",
      "delete": "subordinates"
    },
    "users": {
      "view": "subordinates",
      "create": true,
      "edit": "subordinates",
      "delete": false
    },
    "renewals": {
      "view": "subordinates",
      "manage": "subordinates"
    },
    "serviceTypes": ["training", "wealth", "equity", "insurance"]
  }'::jsonb,
  ARRAY['training', 'wealth', 'equity', 'insurance']::service_type[]
);

-- Sample employee users
INSERT INTO public.users (
  id,
  name,
  email,
  role,
  position,
  created_by_admin_id,
  permissions,
  service_type_access
) VALUES 
(
  uuid_generate_v4(),
  'John Smith',
  'john.smith@example.com',
  'employee',
  'Sales Executive',
  (SELECT id FROM public.users WHERE email = 'admin@example.com'),
  '{
    "leads": {
      "view": "assigned",
      "create": true,
      "edit": "assigned",
      "delete": "created",
      "assign": false,
      "convert": true,
      "import": false
    },
    "customers": {
      "view": "assigned",
      "create": true,
      "edit": "assigned",
      "delete": "created",
      "assign": false,
      "import": false
    },
    "communications": {
      "view": "assigned",
      "create": true,
      "edit": "created",
      "delete": "created"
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
    "serviceTypes": ["training", "wealth"]
  }'::jsonb,
  ARRAY['training', 'wealth']::service_type[]
),
(
  uuid_generate_v4(),
  'Sarah Johnson',
  'sarah.johnson@example.com',
  'relationship_manager',
  'Relationship Manager',
  (SELECT id FROM public.users WHERE email = 'admin@example.com'),
  '{
    "leads": {
      "view": "assigned",
      "create": true,
      "edit": "assigned",
      "delete": "created",
      "assign": false,
      "convert": true,
      "import": false
    },
    "customers": {
      "view": "assigned",
      "create": true,
      "edit": "assigned",
      "delete": "created",
      "assign": false,
      "import": false
    },
    "communications": {
      "view": "assigned",
      "create": true,
      "edit": "created",
      "delete": "created"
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
    "serviceTypes": ["equity", "insurance"]
  }'::jsonb,
  ARRAY['equity', 'insurance']::service_type[]
);

-- Sample leads
INSERT INTO public.leads (
  name,
  email,
  mobile,
  city,
  status,
  lead_status,
  assigned_to,
  created_by,
  total_investment,
  company,
  lead_source,
  referred_by
) VALUES 
(
  'Michael Brown',
  'michael.brown@email.com',
  '+1234567890',
  'New York',
  'new',
  'warm',
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  (SELECT id FROM public.users WHERE email = 'admin@example.com'),
  50000.00,
  'Tech Corp',
  'reference',
  'Existing Client'
),
(
  'Emily Davis',
  'emily.davis@email.com',
  '+1234567891',
  'Los Angeles',
  'follow_up',
  'hot',
  (SELECT id FROM public.users WHERE email = 'sarah.johnson@example.com'),
  (SELECT id FROM public.users WHERE email = 'admin@example.com'),
  75000.00,
  'Finance Inc',
  'walk_in',
  NULL
),
(
  'Robert Wilson',
  'robert.wilson@email.com',
  '+1234567892',
  'Chicago',
  'ready_to_attend',
  'warm',
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  30000.00,
  'Consulting LLC',
  'reference',
  'Partner Network'
);

-- Sample lead service types
INSERT INTO public.lead_service_types (lead_id, service_type) VALUES
((SELECT id FROM public.leads WHERE email = 'michael.brown@email.com'), 'training'),
((SELECT id FROM public.leads WHERE email = 'michael.brown@email.com'), 'wealth'),
((SELECT id FROM public.leads WHERE email = 'emily.davis@email.com'), 'equity'),
((SELECT id FROM public.leads WHERE email = 'emily.davis@email.com'), 'insurance'),
((SELECT id FROM public.leads WHERE email = 'robert.wilson@email.com'), 'training');

-- Sample customers
INSERT INTO public.customers (
  name,
  email,
  mobile,
  city,
  status,
  assigned_to,
  created_by,
  start_date,
  payment_type,
  payment_status,
  total_investment,
  next_renewal,
  batch_no,
  company,
  engagement_flags
) VALUES 
(
  'Jennifer Taylor',
  'jennifer.taylor@email.com',
  '+1234567893',
  'Boston',
  'active',
  (SELECT id FROM public.users WHERE email = 'sarah.johnson@example.com'),
  (SELECT id FROM public.users WHERE email = 'admin@example.com'),
  '2024-01-15'::timestamp,
  'Annual',
  'completed',
  100000.00,
  '2025-01-15'::timestamp,
  'BATCH001',
  'Investment Group',
  '{"welcomeEmail": true, "community": true, "calls": false}'::jsonb
),
(
  'David Anderson',
  'david.anderson@email.com',
  '+1234567894',
  'Seattle',
  'active',
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  '2024-02-01'::timestamp,
  'Quarterly',
  'completed',
  80000.00,
  '2024-05-01'::timestamp,
  'BATCH002',
  'Tech Startup',
  '{"welcomeEmail": true, "community": false, "calls": true}'::jsonb
);

-- Sample customer service types
INSERT INTO public.customer_service_types (customer_id, service_type) VALUES
((SELECT id FROM public.customers WHERE email = 'jennifer.taylor@email.com'), 'equity'),
((SELECT id FROM public.customers WHERE email = 'jennifer.taylor@email.com'), 'insurance'),
((SELECT id FROM public.customers WHERE email = 'david.anderson@email.com'), 'training'),
((SELECT id FROM public.customers WHERE email = 'david.anderson@email.com'), 'wealth');

-- Sample follow-ups
INSERT INTO public.follow_ups (
  date,
  notes,
  next_call_date,
  lead_id,
  created_by,
  is_completed
) VALUES 
(
  NOW() + INTERVAL '1 day',
  'Follow up on training program interest',
  NOW() + INTERVAL '3 days',
  (SELECT id FROM public.leads WHERE email = 'michael.brown@email.com'),
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  false
),
(
  NOW() + INTERVAL '2 days',
  'Discuss investment portfolio options',
  NOW() + INTERVAL '5 days',
  (SELECT id FROM public.leads WHERE email = 'emily.davis@email.com'),
  (SELECT id FROM public.users WHERE email = 'sarah.johnson@example.com'),
  false
);

-- Sample communication records
INSERT INTO public.communication_records (
  lead_id,
  type,
  date,
  notes,
  duration,
  created_by,
  made_by
) VALUES 
(
  (SELECT id FROM public.leads WHERE email = 'michael.brown@email.com'),
  'call',
  NOW() - INTERVAL '1 day',
  'Initial consultation call about wealth management services',
  30,
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com'),
  (SELECT id FROM public.users WHERE email = 'john.smith@example.com')
),
(
  (SELECT id FROM public.leads WHERE email = 'emily.davis@email.com'),
  'email',
  NOW() - INTERVAL '2 days',
  'Sent information about equity investment options',
  NULL,
  (SELECT id FROM public.users WHERE email = 'sarah.johnson@example.com'),
  (SELECT id FROM public.users WHERE email = 'sarah.johnson@example.com')
);
