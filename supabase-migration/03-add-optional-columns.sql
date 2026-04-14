-- Migration to add Income, Profession, and Hobbies columns to leads and customers tables
-- These are optional columns that will be activated across all tabs

-- Add columns to leads table
ALTER TABLE public.leads 
ADD COLUMN income NUMERIC,
ADD COLUMN profession VARCHAR(255),
ADD COLUMN hobbies TEXT;

-- Add columns to customers table  
ALTER TABLE public.customers
ADD COLUMN income NUMERIC,
ADD COLUMN profession VARCHAR(255),
ADD COLUMN hobbies TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public.leads.income IS 'Optional: Annual income of the lead';
COMMENT ON COLUMN public.leads.profession IS 'Optional: Profession/occupation of the lead';
COMMENT ON COLUMN public.leads.hobbies IS 'Optional: Hobbies and interests of the lead';

COMMENT ON COLUMN public.customers.income IS 'Optional: Annual income of the customer';
COMMENT ON COLUMN public.customers.profession IS 'Optional: Profession/occupation of the customer';
COMMENT ON COLUMN public.customers.hobbies IS 'Optional: Hobbies and interests of the customer';
