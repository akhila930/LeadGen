-- Positions Management Table
-- Run this in Supabase SQL Editor

-- Create positions table
CREATE TABLE IF NOT EXISTS public.positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  department VARCHAR(255),
  level VARCHAR(50), -- 'junior', 'senior', 'manager', 'executive'
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_positions_name ON public.positions(name);
CREATE INDEX IF NOT EXISTS idx_positions_department ON public.positions(department);
CREATE INDEX IF NOT EXISTS idx_positions_active ON public.positions(is_active);

-- Insert default positions
INSERT INTO public.positions (name, description, department, level) VALUES
  ('Sales Executive', 'Responsible for lead generation and customer acquisition', 'Sales', 'junior'),
  ('Senior Sales Executive', 'Senior level sales professional with team leadership responsibilities', 'Sales', 'senior'),
  ('Sales Manager', 'Manages sales team and oversees sales operations', 'Sales', 'manager'),
  ('Relationship Manager', 'Manages client relationships and ensures customer satisfaction', 'Customer Relations', 'senior'),
  ('Operations Executive', 'Handles day-to-day operations and process management', 'Operations', 'junior'),
  ('Senior Operations Executive', 'Senior operations professional with process optimization responsibilities', 'Operations', 'senior'),
  ('Accountant', 'Manages financial records and accounting processes', 'Finance', 'junior'),
  ('Senior Accountant', 'Senior financial professional with advanced accounting responsibilities', 'Finance', 'senior'),
  ('Marketing Executive', 'Handles marketing campaigns and brand promotion', 'Marketing', 'junior'),
  ('HR Executive', 'Manages human resources and employee relations', 'Human Resources', 'junior'),
  ('IT Support', 'Provides technical support and system maintenance', 'Technology', 'junior'),
  ('Business Analyst', 'Analyzes business processes and provides insights', 'Analytics', 'senior'),
  ('Customer Support Executive', 'Handles customer queries and support requests', 'Customer Support', 'junior'),
  ('Team Lead', 'Leads a small team and coordinates team activities', 'Management', 'senior'),
  ('Assistant Manager', 'Assists in management duties and team coordination', 'Management', 'manager')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS (Row Level Security)
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Admins and developers can manage positions
CREATE POLICY "Admins can manage positions" ON public.positions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role IN ('admin', 'developer')
    )
  );

-- All authenticated users can view active positions
CREATE POLICY "Users can view active positions" ON public.positions
  FOR SELECT USING (
    is_active = true AND
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid()
    )
  );

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_positions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_positions_updated_at
  BEFORE UPDATE ON public.positions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_positions_updated_at();

-- Grant permissions
GRANT ALL ON public.positions TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Update users table to properly reference positions
-- First, add a new column for position_id (UUID reference)
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS position_id UUID REFERENCES public.positions(id) ON DELETE SET NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_users_position_id ON public.users(position_id);

-- Migrate existing position data (if any)
-- This will try to match existing string positions with created position names
UPDATE public.users
SET position_id = (
  SELECT p.id
  FROM public.positions p
  WHERE LOWER(p.name) = LOWER(users.position)
  AND p.is_active = true
  LIMIT 1
)
WHERE users.position IS NOT NULL
AND users.position != ''
AND users.position_id IS NULL;

-- Note: Keep the old 'position' column for backward compatibility during transition
-- You can drop it later once all systems are updated:
-- ALTER TABLE public.users DROP COLUMN position;
