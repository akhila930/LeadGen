-- Supabase CRM Database Schema
-- Run this in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM (
  'developer',
  'admin', 
  'employee',
  'relationship_manager',
  'operations_executive',
  'accountant',
  'senior_sales_manager',
  'junior_sales_manager',
  'manager',
  'executive'
);

CREATE TYPE service_type AS ENUM (
  'training',
  'wealth', 
  'equity',
  'insurance',
  'mutual_funds',
  'PMS',
  'AIF',
  'others'
);

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'employee',
  position VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by_admin_id UUID REFERENCES public.users(id),
  employee_creation_limit INTEGER,
  logo_url VARCHAR(255),
  google_id VARCHAR(255),
  permissions JSONB DEFAULT '{}'::jsonb,
  gmail_connected BOOLEAN DEFAULT FALSE,
  service_type_access service_type[] DEFAULT ARRAY['training']::service_type[]
);

-- Leads table
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  mobile VARCHAR(50) NOT NULL,
  city VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'new',
  lead_status VARCHAR(50) DEFAULT 'not_contacted' CHECK (lead_status IN ('hot', 'warm', 'cold', 'not_contacted')),
  assigned_to UUID REFERENCES public.users(id),
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total_investment NUMERIC,
  company VARCHAR(255),
  lead_source VARCHAR(50) CHECK (lead_source IN ('walk_in', 'reference')),
  referred_by VARCHAR(255),
  last_webinar_date TIMESTAMP WITH TIME ZONE
);

-- Lead service types junction table
CREATE TABLE public.lead_service_types (
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  service_type service_type,
  PRIMARY KEY (lead_id, service_type)
);

-- Customers table
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  mobile VARCHAR(50) NOT NULL,
  city VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  assigned_to UUID REFERENCES public.users(id),
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  start_date TIMESTAMP WITH TIME ZONE,
  lead_id UUID REFERENCES public.leads(id),
  payment_type VARCHAR(100),
  payment_status VARCHAR(50) CHECK (payment_status IN ('completed', 'not_completed')),
  total_investment NUMERIC,
  next_renewal TIMESTAMP WITH TIME ZONE,
  next_review TIMESTAMP WITH TIME ZONE,
  review_remarks TEXT,
  batch_no VARCHAR(100),
  dob TIMESTAMP WITH TIME ZONE,
  address TEXT,
  company VARCHAR(255),
  engagement_flags JSONB DEFAULT '{"welcomeEmail": false, "community": false, "calls": false}'::jsonb
);

-- Customer service types junction table
CREATE TABLE public.customer_service_types (
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  service_type service_type,
  PRIMARY KEY (customer_id, service_type)
);

-- Follow-ups table
CREATE TABLE public.follow_ups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  notes TEXT,
  next_call_date TIMESTAMP WITH TIME ZONE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_completed BOOLEAN DEFAULT FALSE,
  CONSTRAINT single_entity_reference CHECK (
    (lead_id IS NULL AND customer_id IS NOT NULL) OR
    (lead_id IS NOT NULL AND customer_id IS NULL)
  )
);

-- Communication records table
CREATE TABLE public.communication_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('call', 'email', 'meeting', 'other', 'remark')),
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  notes TEXT,
  duration INTEGER,
  recording_url TEXT,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  made_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  recording_data BYTEA,
  email_subject VARCHAR(255),
  email_body TEXT,
  remark_text TEXT,
  email_sent BOOLEAN DEFAULT FALSE,
  email_message_id TEXT,
  email_in_reply_to TEXT,
  email_references TEXT[],
  is_reply BOOLEAN DEFAULT FALSE,
  CONSTRAINT single_entity_reference CHECK (
    (lead_id IS NULL AND customer_id IS NOT NULL) OR
    (lead_id IS NOT NULL AND customer_id IS NULL)
  )
);

-- Renewal history table
CREATE TABLE public.renewal_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  amount NUMERIC,
  status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'renewed', 'cancelled', 'expired')),
  notes TEXT,
  next_renewal_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Google tokens table
CREATE TABLE public.google_tokens (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service types reference table
CREATE TABLE public.service_types (
  id service_type PRIMARY KEY,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE
);

-- Insert default service types
INSERT INTO public.service_types (id, display_name, description, is_active) VALUES
('training', 'Training', 'Training services for wealth management', true),
('wealth', 'Wealth Management', 'Wealth management consulting services', true),
('equity', 'Equity', 'Equity investment services', true),
('insurance', 'Insurance', 'Insurance advisory services', true),
('mutual_funds', 'Mutual Funds', 'Mutual funds investment services', true),
('PMS', 'Portfolio Management', 'Portfolio management services', true),
('AIF', 'Alternative Investment Fund', 'AIF investment services', true),
('others', 'Other Services', 'Miscellaneous services', true);

-- Create indexes for better performance
CREATE INDEX idx_leads_assigned_to ON public.leads(assigned_to);
CREATE INDEX idx_leads_created_by ON public.leads(created_by);
CREATE INDEX idx_leads_status ON public.leads(status);
CREATE INDEX idx_leads_email ON public.leads(email);

CREATE INDEX idx_customers_assigned_to ON public.customers(assigned_to);
CREATE INDEX idx_customers_created_by ON public.customers(created_by);
CREATE INDEX idx_customers_status ON public.customers(status);
CREATE INDEX idx_customers_next_renewal ON public.customers(next_renewal);
CREATE INDEX idx_customers_email ON public.customers(email);

CREATE INDEX idx_communication_records_lead_id ON public.communication_records(lead_id);
CREATE INDEX idx_communication_records_customer_id ON public.communication_records(customer_id);
CREATE INDEX idx_communication_records_date ON public.communication_records(date);
CREATE INDEX idx_communication_records_type ON public.communication_records(type);

CREATE INDEX idx_follow_ups_lead_id ON public.follow_ups(lead_id);
CREATE INDEX idx_follow_ups_customer_id ON public.follow_ups(customer_id);
CREATE INDEX idx_follow_ups_date ON public.follow_ups(date);
CREATE INDEX idx_follow_ups_next_call_date ON public.follow_ups(next_call_date);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_follow_ups_updated_at BEFORE UPDATE ON public.follow_ups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_communication_records_updated_at BEFORE UPDATE ON public.communication_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_renewal_history_updated_at BEFORE UPDATE ON public.renewal_history FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_google_tokens_updated_at BEFORE UPDATE ON public.google_tokens FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
