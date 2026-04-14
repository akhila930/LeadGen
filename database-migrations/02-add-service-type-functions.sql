-- Migration: Add helper functions for service type management
-- These functions help determine if services are paid and manage business logic

-- Function to check if a service type is paid
CREATE OR REPLACE FUNCTION public.is_service_type_paid(service_type_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.service_types 
    WHERE id = service_type_id 
    AND is_paid = TRUE 
    AND is_active = TRUE
  );
END;
$$;

-- Function to check if a customer has any paid services
CREATE OR REPLACE FUNCTION public.customer_has_paid_services(customer_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.customer_service_types cst
    JOIN public.service_types st ON cst.service_type = st.id
    WHERE cst.customer_id = customer_uuid 
    AND st.is_paid = TRUE 
    AND st.is_active = TRUE
  );
END;
$$;

-- Function to get all paid service types for a customer
CREATE OR REPLACE FUNCTION public.get_customer_paid_services(customer_uuid UUID)
RETURNS TABLE(service_type TEXT, display_name TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT st.id, st.display_name
  FROM public.customer_service_types cst
  JOIN public.service_types st ON cst.service_type = st.id
  WHERE cst.customer_id = customer_uuid 
  AND st.is_paid = TRUE 
  AND st.is_active = TRUE;
END;
$$;

-- Function to validate payment fields based on service types
CREATE OR REPLACE FUNCTION public.validate_customer_payment_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  has_paid_services BOOLEAN;
BEGIN
  -- Check if customer has paid services
  SELECT public.customer_has_paid_services(NEW.id) INTO has_paid_services;
  
  -- If customer has paid services, ensure payment fields are set
  IF has_paid_services THEN
    IF NEW.payment_type IS NULL THEN
      RAISE EXCEPTION 'Payment type is required for customers with paid services';
    END IF;
    
    IF NEW.next_renewal IS NULL THEN
      RAISE EXCEPTION 'Next renewal date is required for customers with paid services';
    END IF;
  ELSE
    -- If no paid services, clear payment fields
    NEW.payment_type := NULL;
    NEW.payment_status := NULL;
    NEW.next_renewal := NULL;
    NEW.next_review := NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to validate payment fields on customer insert/update
DROP TRIGGER IF EXISTS validate_customer_payment_trigger ON public.customers;
CREATE TRIGGER validate_customer_payment_trigger
  BEFORE INSERT OR UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_customer_payment_fields();

-- Add comments for documentation
COMMENT ON FUNCTION public.is_service_type_paid(TEXT) IS 'Returns true if the given service type requires payment';
COMMENT ON FUNCTION public.customer_has_paid_services(UUID) IS 'Returns true if the customer has any paid service types';
COMMENT ON FUNCTION public.get_customer_paid_services(UUID) IS 'Returns all paid service types for a customer';
COMMENT ON FUNCTION public.validate_customer_payment_fields() IS 'Trigger function to validate payment fields based on service types';
