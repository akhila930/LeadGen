-- Migration: Add is_paid flag to service_types table
-- This migration adds support for distinguishing between paid and free services
-- Only 'training' will be a paid service, all others will be free

-- Add is_paid column to service_types table
ALTER TABLE public.service_types 
ADD COLUMN is_paid BOOLEAN DEFAULT FALSE;

-- Update existing service types
-- Set training as paid service
UPDATE public.service_types 
SET is_paid = TRUE 
WHERE id = 'training';

-- Ensure all other services are marked as free (explicit update for clarity)
UPDATE public.service_types 
SET is_paid = FALSE 
WHERE id IN ('wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others');

-- Add comment to document the business logic
COMMENT ON COLUMN public.service_types.is_paid IS 'Indicates whether this service type requires payment and renewal management. Only training is currently a paid service.';

-- Create index for performance (if we frequently query by is_paid)
CREATE INDEX idx_service_types_is_paid ON public.service_types(is_paid);

-- Verify the changes
SELECT id, display_name, is_paid 
FROM public.service_types 
ORDER BY is_paid DESC, id;
