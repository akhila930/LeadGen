import { apiService } from '@/lib/supabase/api';
import { Customer, RenewalHistory, ServiceType } from '@/types';
import {
  requiresPaymentFields,
  validatePaymentData,
  customerHasPaidServices
} from '@/lib/serviceTypes';

/**
 * Fetches all customers accessible to the current user from Supabase.
 * @param developerAdminFilterId Optional ID of admin to filter by (for developer role)
 * @returns Promise resolving to an array of Customer objects.
 */
const getAllCustomers = async (developerAdminFilterId?: string | null): Promise<Customer[]> => {
  try {
    console.log(`[Frontend customerService] Calling getAllCustomers with adminId: ${developerAdminFilterId}`);
    const filters = developerAdminFilterId ? { adminId: developerAdminFilterId } : undefined;
    const customers = await apiService.getCustomers(filters);
    console.log(`[Frontend customerService] getAllCustomers response:`, customers);
    return customers;
  } catch (error) {
    console.error('[Frontend customerService] Failed to fetch customers from Supabase:', error);
    throw error;
  }
};

/**
 * Creates a new customer via Supabase.
 * @param customerData Data for the new customer
 * @returns Promise resolving to the newly created Customer object.
 */
const createCustomer = async (customerData: Omit<Customer, 'id' | 'createdAt' | 'followUps' | 'renewalHistory' | 'communicationHistory'>): Promise<Customer> => {
  try {
    console.log('Creating customer with data:', customerData);

    // Validate payment data based on service types
    const serviceTypes = customerData.serviceTypes || [];
    const paymentValidation = validatePaymentData(serviceTypes, {
      paymentType: customerData.paymentType,
      paymentStatus: customerData.paymentStatus,
      nextRenewal: customerData.nextRenewal
    });

    if (!paymentValidation.isValid) {
      throw new Error(`Payment validation failed: ${paymentValidation.errors.join(', ')}`);
    }

    // Clear payment fields for free services
    const hasPaidServices = customerHasPaidServices(serviceTypes);
    const processedData = { ...customerData };

    if (!hasPaidServices) {
      // Clear payment-related fields for customers with only free services
      processedData.paymentType = undefined;
      processedData.paymentStatus = undefined;
      processedData.nextRenewal = undefined;
      processedData.nextReview = undefined;
      console.log('Cleared payment fields for customer with only free services');
    }

    // Transform the data to match Supabase API expectations
    const supabaseData = {
      name: processedData.name,
      email: processedData.email,
      mobile: processedData.mobile,
      city: processedData.city,
      status: processedData.status,
      assignedTo: processedData.assignedTo,
      startDate: processedData.startDate,
      leadId: processedData.leadId,
      paymentType: processedData.paymentType,
      paymentStatus: processedData.paymentStatus,
      aum: processedData.aum,
      nextRenewal: processedData.nextRenewal,
      nextReview: processedData.nextReview,
      reviewRemarks: processedData.reviewRemarks,
      batchNo: processedData.batchNo,
      dob: processedData.dob,
      address: processedData.address,
      company: processedData.company,
      engagementFlags: processedData.engagementFlags,
      serviceTypes: processedData.serviceTypes || []
    };

    const response = await apiService.createCustomer(supabaseData);
    console.log('Customer creation response:', response);

    return response as Customer;
  } catch (error) {
    console.error('Failed to create customer via Supabase:', error);
    throw error;
  }
};

/**
 * Updates an existing customer via Supabase.
 * @param customerId The ID of the customer to update.
 * @param updateData An object containing the fields to update.
 * @returns Promise resolving to the updated Customer object.
 */
const updateCustomer = async (customerId: string | number, updateData: Partial<Omit<Customer, 'id' | 'createdAt' | 'followUps' | 'renewalHistory' | 'communicationHistory'>>): Promise<Customer> => {
  try {
    console.log(`Updating customer ${customerId} with data:`, updateData);
    console.log(`Service types in updateData:`, updateData.serviceTypes);

    // Validate payment data if service types are being updated
    if (updateData.serviceTypes) {
      const paymentValidation = validatePaymentData(updateData.serviceTypes, {
        paymentType: updateData.paymentType,
        paymentStatus: updateData.paymentStatus,
        nextRenewal: updateData.nextRenewal
      });

      if (!paymentValidation.isValid) {
        throw new Error(`Payment validation failed: ${paymentValidation.errors.join(', ')}`);
      }

      // Clear payment fields for free services
      const hasPaidServices = customerHasPaidServices(updateData.serviceTypes);
      if (!hasPaidServices) {
        updateData.paymentType = undefined;
        updateData.paymentStatus = undefined;
        updateData.nextRenewal = undefined;
        updateData.nextReview = undefined;
        console.log('Cleared payment fields for customer with only free services');
      }
    }

    // Transform frontend field names to Supabase database column names
    const supabaseUpdates: any = {};

    // Map frontend field names to database column names
    if (updateData.name !== undefined) supabaseUpdates.name = updateData.name;
    if (updateData.email !== undefined) supabaseUpdates.email = updateData.email;
    if (updateData.mobile !== undefined) supabaseUpdates.mobile = updateData.mobile;
    if (updateData.city !== undefined) supabaseUpdates.city = updateData.city;
    if (updateData.status !== undefined) supabaseUpdates.status = updateData.status;
    if (updateData.assignedTo !== undefined) supabaseUpdates.assigned_to = updateData.assignedTo;
    if (updateData.leadId !== undefined) supabaseUpdates.lead_id = updateData.leadId;
    if (updateData.paymentType !== undefined) supabaseUpdates.payment_type = updateData.paymentType;
    if (updateData.paymentStatus !== undefined) supabaseUpdates.payment_status = updateData.paymentStatus;
    if (updateData.aum !== undefined) supabaseUpdates.aum = updateData.aum;
    if (updateData.reviewRemarks !== undefined) supabaseUpdates.review_remarks = updateData.reviewRemarks;
    if (updateData.batchNo !== undefined) supabaseUpdates.batch_no = updateData.batchNo;
    if (updateData.address !== undefined) supabaseUpdates.address = updateData.address;
    if (updateData.company !== undefined) supabaseUpdates.company = updateData.company;
    if (updateData.engagementFlags !== undefined) supabaseUpdates.engagement_flags = updateData.engagementFlags;
    if (updateData.serviceTypes !== undefined) supabaseUpdates.serviceTypes = updateData.serviceTypes;

    // Handle date fields - convert to ISO strings if they are Date objects
    if (updateData.startDate !== undefined) {
      supabaseUpdates.start_date = updateData.startDate instanceof Date
        ? updateData.startDate.toISOString()
        : updateData.startDate;
    }
    if (updateData.dob !== undefined) {
      supabaseUpdates.dob = updateData.dob instanceof Date
        ? updateData.dob.toISOString()
        : updateData.dob;
    }
    if (updateData.nextRenewal !== undefined) {
      supabaseUpdates.next_renewal = updateData.nextRenewal instanceof Date
        ? updateData.nextRenewal.toISOString()
        : updateData.nextRenewal;
    }
    if (updateData.nextReview !== undefined) {
      supabaseUpdates.next_review = updateData.nextReview instanceof Date
        ? updateData.nextReview.toISOString()
        : updateData.nextReview;
    }

    console.log(`Transformed updates for Supabase:`, supabaseUpdates);
    console.log(`Service types being sent to API:`, supabaseUpdates.serviceTypes);

    const updatedCustomer = await apiService.updateCustomer(String(customerId), supabaseUpdates);
    console.log(`Customer ${customerId} updated successfully:`, updatedCustomer);

    return updatedCustomer as Customer;
  } catch (error) {
    console.error(`Failed to update customer ${customerId} via Supabase:`, error);
    throw error;
  }
};

/**
 * Deletes a customer via Supabase.
 * @param customerId The ID of the customer to delete.
 * @returns Promise resolving when the deletion is successful.
 */
const deleteCustomer = async (customerId: string | number): Promise<void> => {
  try {
    console.log(`Deleting customer ${customerId}`);
    await apiService.deleteCustomer(String(customerId));
    console.log(`Customer ${customerId} deleted successfully`);
  } catch (error) {
    console.error(`Failed to delete customer ${customerId} via Supabase:`, error);
    throw error;
  }
};

/**
 * Clears all customers via Supabase.
 * Requires appropriate admin permissions.
 * @returns Promise resolving when the deletion is successful.
 */
const clearAllCustomers = async (): Promise<void> => {
  try {
    console.log('Clearing all customers');
    // Note: This would need to be implemented in the Supabase API service
    // For now, we'll throw an error to indicate this feature needs implementation
    throw new Error('Clear all customers feature not yet implemented for Supabase');
  } catch (error) {
    console.error(`Failed to clear all customers:`, error);
    throw error;
  }
};

/**
 * Adds a renewal history entry for a customer via Supabase.
 * @param customerId The ID of the customer.
 * @param renewalEntry Data for the new renewal history.
 * @returns Promise resolving to the newly created RenewalHistory object.
 */
const addRenewalHistory = async (
  customerId: string | number,
  renewalEntry: Omit<RenewalHistory, 'id' | 'date'> // Input from frontend, id/date are set by backend
): Promise<RenewalHistory> => {
  try {
    console.log(`Adding renewal history for customer ${customerId}:`, renewalEntry);

    // Transform the data to match Supabase API expectations
    const renewalData = {
      amount: renewalEntry.amount,
      status: renewalEntry.status,
      notes: renewalEntry.notes,
      nextRenewalDate: renewalEntry.nextRenewalDate
    };

    const newRenewal = await apiService.addRenewalHistory(String(customerId), renewalData);
    console.log(`Renewal history added successfully:`, newRenewal);

    return newRenewal as RenewalHistory;
  } catch (error) {
    console.error(`Failed to add renewal history for customer ${customerId} via Supabase:`, error);
    throw error;
  }
};

/**
 * Gets customers that have paid services (for renewal management)
 * @param developerAdminFilterId Optional ID of admin to filter by (for developer role)
 * @returns Promise resolving to an array of Customer objects with paid services.
 */
const getCustomersWithPaidServices = async (developerAdminFilterId?: string | null): Promise<Customer[]> => {
  try {
    const allCustomers = await getAllCustomers(developerAdminFilterId);
    return allCustomers.filter(customer =>
      customerHasPaidServices(customer.serviceTypes || [])
    );
  } catch (error) {
    console.error('Failed to fetch customers with paid services:', error);
    throw error;
  }
};

/**
 * Validates if a customer should have renewal management based on their service types
 * @param customer The customer to validate
 * @returns boolean indicating if renewal management is applicable
 */
const shouldManageRenewal = (customer: Customer): boolean => {
  return customerHasPaidServices(customer.serviceTypes || []);
};

/**
 * Gets customers that require renewal management (have paid services and renewal dates)
 * @param developerAdminFilterId Optional ID of admin to filter by (for developer role)
 * @returns Promise resolving to an array of Customer objects requiring renewal management.
 */
const getCustomersRequiringRenewal = async (developerAdminFilterId?: string | null): Promise<Customer[]> => {
  try {
    const customersWithPaidServices = await getCustomersWithPaidServices(developerAdminFilterId);
    return customersWithPaidServices.filter(customer =>
      customer.nextRenewal !== undefined && customer.nextRenewal !== null
    );
  } catch (error) {
    console.error('Failed to fetch customers requiring renewal:', error);
    throw error;
  }
};

export const customerService = {
  getAllCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  clearAllCustomers,
  addRenewalHistory,
  getCustomersWithPaidServices,
  getCustomersRequiringRenewal,
  shouldManageRenewal,
};