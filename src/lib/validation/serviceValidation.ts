/**
 * Service Type Validation Utilities
 * 
 * This module provides comprehensive validation for service types,
 * particularly for paid vs free service business logic.
 */

import { ServiceType, Customer, Lead } from '@/types';
import { 
  isServiceTypePaid, 
  customerHasPaidServices, 
  requiresPaymentFields,
  validatePaymentData 
} from '@/lib/serviceTypes';

// Validation error types
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

/**
 * Validates customer data based on service types
 */
export function validateCustomerData(customerData: {
  serviceTypes: ServiceType[];
  paymentType?: string;
  paymentStatus?: string;
  nextRenewal?: Date | string | null;
  nextReview?: Date | string | null;
  company?: string;
  aum?: string | number;
}): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];
  
  const { serviceTypes } = customerData;
  const hasPaidServices = customerHasPaidServices(serviceTypes);
  
  // Validate paid service requirements
  if (hasPaidServices) {
    // Payment type is required for paid services
    if (!customerData.paymentType) {
      errors.push({
        field: 'paymentType',
        message: 'Payment type is required for paid services (Training)',
        code: 'PAYMENT_TYPE_REQUIRED'
      });
    }
    
    // Next renewal is required for paid services
    if (!customerData.nextRenewal) {
      errors.push({
        field: 'nextRenewal',
        message: 'Next renewal date is required for paid services (Training)',
        code: 'RENEWAL_DATE_REQUIRED'
      });
    }
    
    // Company is typically required for training services
    if (serviceTypes.includes('training') && !customerData.company) {
      errors.push({
        field: 'company',
        message: 'Company is required for Training services',
        code: 'COMPANY_REQUIRED'
      });
    }
    
    // Total Investment is typically required for training services
    if (serviceTypes.includes('training') && !customerData.aum) {
      errors.push({
        field: 'aum',
        message: 'Total Investment is required for Training services',
        code: 'TOTAL_INVESTMENT_REQUIRED'
      });
    }
  } else {
    // Warn if payment fields are set for free services
    if (customerData.paymentType) {
      warnings.push('Payment type is not needed for free services and will be cleared');
    }
    
    if (customerData.nextRenewal) {
      warnings.push('Renewal date is not needed for free services and will be cleared');
    }
  }
  
  // Validate renewal date is in the future for paid services
  if (hasPaidServices && customerData.nextRenewal) {
    const renewalDate = new Date(customerData.nextRenewal);
    const now = new Date();
    
    if (renewalDate <= now) {
      errors.push({
        field: 'nextRenewal',
        message: 'Renewal date must be in the future',
        code: 'INVALID_RENEWAL_DATE'
      });
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validates lead data for conversion to customer
 */
export function validateLeadToCustomerConversion(leadData: {
  serviceTypes: ServiceType[];
  paymentType?: string;
  nextRenewal?: Date | string | null;
  company?: string;
  aum?: string | number;
}): ValidationResult {
  // Use the same validation logic as customer data
  return validateCustomerData({
    ...leadData,
    paymentStatus: undefined, // Not required for conversion
    nextReview: undefined
  });
}

/**
 * Validates service type changes for existing customers
 */
export function validateServiceTypeChange(
  currentServiceTypes: ServiceType[],
  newServiceTypes: ServiceType[],
  customerData: {
    paymentType?: string;
    nextRenewal?: Date | string | null;
    hasRenewalHistory?: boolean;
  }
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];
  
  const currentlyHasPaid = customerHasPaidServices(currentServiceTypes);
  const willHavePaid = customerHasPaidServices(newServiceTypes);
  
  // Check if removing paid services when customer has renewal history
  if (currentlyHasPaid && !willHavePaid && customerData.hasRenewalHistory) {
    warnings.push(
      'Removing paid services from customer with renewal history. ' +
      'Consider keeping renewal data for historical purposes.'
    );
  }
  
  // Check if adding paid services without payment setup
  if (!currentlyHasPaid && willHavePaid) {
    if (!customerData.paymentType) {
      errors.push({
        field: 'paymentType',
        message: 'Payment type must be set when adding paid services',
        code: 'PAYMENT_SETUP_REQUIRED'
      });
    }
    
    if (!customerData.nextRenewal) {
      errors.push({
        field: 'nextRenewal',
        message: 'Renewal date must be set when adding paid services',
        code: 'RENEWAL_SETUP_REQUIRED'
      });
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validates bulk operations on customers
 */
export function validateBulkCustomerOperation(
  customers: Array<{
    id: string;
    serviceTypes: ServiceType[];
    paymentType?: string;
    nextRenewal?: Date | string | null;
  }>,
  operation: 'update' | 'delete'
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];
  
  const customersWithPaidServices = customers.filter(c => 
    customerHasPaidServices(c.serviceTypes)
  );
  
  if (operation === 'delete' && customersWithPaidServices.length > 0) {
    warnings.push(
      `${customersWithPaidServices.length} customers with paid services will be deleted. ` +
      'Ensure renewal obligations are handled appropriately.'
    );
  }
  
  // Validate each customer
  customers.forEach((customer, index) => {
    const validation = validateCustomerData(customer);
    validation.errors.forEach(error => {
      errors.push({
        ...error,
        field: `customers[${index}].${error.field}`,
        message: `Customer ${customer.id}: ${error.message}`
      });
    });
  });
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validates renewal management operations
 */
export function validateRenewalOperation(
  customer: {
    serviceTypes: ServiceType[];
    nextRenewal?: Date | string | null;
  },
  operation: 'create' | 'update' | 'delete'
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];
  
  const hasPaidServices = customerHasPaidServices(customer.serviceTypes);
  
  if (!hasPaidServices) {
    errors.push({
      field: 'serviceTypes',
      message: 'Renewal operations are only available for customers with paid services (Training)',
      code: 'NO_PAID_SERVICES'
    });
  }
  
  if (operation === 'create' && !customer.nextRenewal) {
    errors.push({
      field: 'nextRenewal',
      message: 'Next renewal date is required for renewal operations',
      code: 'RENEWAL_DATE_REQUIRED'
    });
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Helper function to format validation errors for display
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  return errors.map(error => error.message).join('; ');
}

/**
 * Helper function to check if validation has specific error code
 */
export function hasValidationError(result: ValidationResult, code: string): boolean {
  return result.errors.some(error => error.code === code);
}
