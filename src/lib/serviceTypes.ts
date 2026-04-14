/**
 * Service Type Management Utilities
 * 
 * This module provides utilities for managing service types,
 * particularly distinguishing between paid and free services.
 */

import { 
  ServiceType, 
  ServiceTypeConfig, 
  SERVICE_TYPE_CONFIGS,
  isServiceTypePaid,
  getPaidServiceTypes,
  getFreeServiceTypes,
  customerHasPaidServices
} from '@/types';

/**
 * Get service type configuration
 */
export function getServiceTypeConfig(serviceType: ServiceType): ServiceTypeConfig {
  return {
    id: serviceType,
    ...SERVICE_TYPE_CONFIGS[serviceType]
  };
}

/**
 * Get all service type configurations
 */
export function getAllServiceTypeConfigs(): ServiceTypeConfig[] {
  return Object.entries(SERVICE_TYPE_CONFIGS).map(([id, config]) => ({
    id: id as ServiceType,
    ...config
  }));
}

/**
 * Check if payment fields are required for given service types
 */
export function requiresPaymentFields(serviceTypes: ServiceType[]): boolean {
  return customerHasPaidServices(serviceTypes);
}

/**
 * Check if renewal management is required for given service types
 */
export function requiresRenewalManagement(serviceTypes: ServiceType[]): boolean {
  return customerHasPaidServices(serviceTypes);
}

/**
 * Validate payment data based on service types
 */
export function validatePaymentData(
  serviceTypes: ServiceType[],
  paymentData: {
    paymentType?: string;
    paymentStatus?: string;
    nextRenewal?: Date;
  }
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const hasPaidServices = requiresPaymentFields(serviceTypes);

  if (hasPaidServices) {
    if (!paymentData.paymentType) {
      errors.push('Payment type is required for paid services');
    }
    
    if (!paymentData.nextRenewal) {
      errors.push('Next renewal date is required for paid services');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get display name for service type
 */
export function getServiceTypeDisplayName(serviceType: ServiceType): string {
  return SERVICE_TYPE_CONFIGS[serviceType]?.display_name || serviceType;
}

/**
 * Get service types that should show payment fields in UI
 */
export function getServiceTypesRequiringPayment(): ServiceType[] {
  return getPaidServiceTypes();
}

/**
 * Check if a customer with given service types should show renewal options
 */
export function shouldShowRenewalOptions(serviceTypes: ServiceType[]): boolean {
  return requiresRenewalManagement(serviceTypes);
}

/**
 * Filter service types to only paid ones
 */
export function filterPaidServiceTypes(serviceTypes: ServiceType[]): ServiceType[] {
  return serviceTypes.filter(serviceType => isServiceTypePaid(serviceType));
}

/**
 * Filter service types to only free ones
 */
export function filterFreeServiceTypes(serviceTypes: ServiceType[]): ServiceType[] {
  return serviceTypes.filter(serviceType => !isServiceTypePaid(serviceType));
}

/**
 * Get payment summary for service types
 */
export function getServiceTypePaymentSummary(serviceTypes: ServiceType[]): {
  paidServices: ServiceType[];
  freeServices: ServiceType[];
  requiresPayment: boolean;
  requiresRenewal: boolean;
} {
  const paidServices = filterPaidServiceTypes(serviceTypes);
  const freeServices = filterFreeServiceTypes(serviceTypes);

  return {
    paidServices,
    freeServices,
    requiresPayment: paidServices.length > 0,
    requiresRenewal: paidServices.length > 0
  };
}

/**
 * Constants for easy access
 */
export const PAID_SERVICE_TYPES = getPaidServiceTypes();
export const FREE_SERVICE_TYPES = getFreeServiceTypes();

// Re-export utility functions for convenience
export {
  isServiceTypePaid,
  getPaidServiceTypes,
  getFreeServiceTypes,
  customerHasPaidServices
};
