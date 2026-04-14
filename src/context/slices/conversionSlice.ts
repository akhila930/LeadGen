import { Lead, Customer, PaymentType } from '@/types';
import { apiService } from '@/lib/supabase/api';

// Add ConversionState interface with Record<string, never> to avoid linter warnings
export type ConversionState = Record<string, never>;

export interface ConversionActions {
  convertLeadToCustomer: (leadId: string | number) => Promise<Customer | null>;
}

export const useConversionSlice = (
  leads: Lead[],
  updateLeadInternal: (lead: Lead) => Promise<void>,
  removeLeadFromLocalState: (leadId: string | number) => void,
  addCustomerInternal: (customerData: Omit<Customer, 'id' | 'createdAt' | 'followUps' | 'renewalHistory'>) => Promise<Customer>
): ConversionActions => {
  
  const convertLeadToCustomer = async (leadId: string | number): Promise<Customer | null> => {
    console.log("Converting lead to customer:", leadId);
    const lead = leads.find(l => l.id === leadId);

    if (!lead) {
        console.error("Lead not found for conversion:", leadId);
        return null;
    }
    
    const baseCustomerData: Omit<Customer, 'id' | 'createdAt' | 'followUps' | 'renewalHistory'> = {
      leadId,
      name: lead.name,
      mobile: lead.mobile,
      email: lead.email,
      city: lead.city,
      serviceTypes: lead.serviceTypes,
      aum: lead.aum,
      assignedTo: lead.assignedTo || undefined,
      startDate: new Date(),
      nextRenewal: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
      paymentType: 'full_payment',
      engagementFlags: {
        welcomeEmail: false,
        community: false,
        calls: false,
      },
      status: lead.serviceTypes?.includes('training') 
        ? 'email_sent' 
        : 'email_sent',
    };

    try {
      // Use the backend conversion function that handles both customer creation and lead deletion
      const conversionResult = await apiService.convertLeadToCustomer(
        String(leadId),
        baseCustomerData,
        lead.serviceTypes || []
      );

      // Remove the lead from local state since it's been converted (backend already deleted it)
      removeLeadFromLocalState(leadId);

      // Create a customer object for the return value
      const newCustomer: Customer = {
        id: conversionResult.customer_id || `customer-${Date.now()}`,
        leadId: String(leadId),
        name: lead.name,
        email: lead.email,
        mobile: lead.mobile,
        city: lead.city,
        serviceTypes: lead.serviceTypes || [],
        status: 'email_sent',
        assignedTo: lead.assignedTo,
        createdAt: new Date(),
        startDate: new Date(),
        nextRenewal: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        paymentType: 'full_payment' as PaymentType,
        engagementFlags: {
          welcomeEmail: false,
          community: false,
          calls: false,
        },
        followUps: [],
        renewalHistory: []
      };

      console.log(`Lead ${leadId} successfully converted to customer and removed from leads`);
      return newCustomer;
    } catch (error: any) {
        console.error("Error converting lead to customer:", error);

        // Handle specific error cases
        if (error?.code === '23505') {
          // Unique constraint violation
          if (error?.details?.includes('mobile')) {
            throw new Error(`A customer with mobile number ${lead.mobile} already exists. Please check if this lead has already been converted.`);
          } else if (error?.details?.includes('email')) {
            throw new Error(`A customer with email ${lead.email} already exists. Please check if this lead has already been converted.`);
          } else {
            throw new Error('This lead appears to already exist as a customer. Please check for duplicates.');
          }
        }

        // Re-throw the original error for other cases
        throw error;
    }
  };
  
  return {
    convertLeadToCustomer
  };
};
