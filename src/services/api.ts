import { apiService as supabaseApiService } from '@/lib/supabase/api';
import { supabase } from '@/lib/supabase/config';

// Legacy API wrapper that now uses Supabase
// This maintains compatibility with existing code while using Supabase backend

console.log('Using Supabase API service'); // Debug log


// Legacy API wrapper functions that route to Supabase
// This maintains compatibility with existing code

// API helper functions that route to Supabase
const get = async <T = unknown>(endpoint: string, params?: Record<string, unknown>): Promise<T> => {
  try {
    console.log(`Legacy API GET request to: ${endpoint} with params:`, params);

    // Route different endpoints to appropriate Supabase functions
    if (endpoint.includes('/api/auth/me')) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      return profile as T;
    }

    if (endpoint.includes('/api/users')) {
      const data = await supabaseApiService.getUsers();
      return data as T;
    }

    if (endpoint.includes('/api/leads')) {
      // Extract adminId from URL parameters if present
      const url = new URL(endpoint, 'http://localhost');
      const adminId = url.searchParams.get('adminId');
      const filters = { ...(params as any), adminId: adminId || undefined };
      const data = await supabaseApiService.getLeads(filters);
      return data as T;
    }

    if (endpoint.includes('/api/customers')) {
      // Extract adminId from URL parameters if present
      const url = new URL(endpoint, 'http://localhost');
      const adminId = url.searchParams.get('adminId');
      const filters = { ...(params as any), adminId: adminId || undefined };
      const data = await supabaseApiService.getCustomers(filters);
      return data as T;
    }

    if (endpoint.includes('/api/dashboard/stats')) {
      const data = await supabaseApiService.getDashboardStats();
      return data as T;
    }

    if (endpoint.includes('/api/dashboard/service-distribution')) {
      // Extract adminId from URL parameters
      const url = new URL(endpoint, 'http://localhost');
      const adminId = url.searchParams.get('adminId');
      const data = await supabaseApiService.getServiceTypeDistribution(adminId);
      return data as T;
    }

    if (endpoint.includes('/api/service-types')) {
      const data = await supabaseApiService.getServiceTypes();
      return data as T;
    }

    if (endpoint.includes('/api/employee-stats')) {
      // Extract adminId from URL parameters if present
      const url = new URL(endpoint, 'http://localhost');
      const adminId = url.searchParams.get('adminId');
      const data = await supabaseApiService.getEmployeeStats(adminId || undefined);
      return data as T;
    }

    if (endpoint.includes('/api/admin-stats')) {
      const data = await supabaseApiService.getAdminStats();
      return data as T;
    }

    if (endpoint.includes('/api/communications')) {
      // Check if it's a specific entity endpoint
      const entityMatch = endpoint.match(/\/api\/communications\/(lead|customer)\/(.+)/);
      if (entityMatch) {
        const [, entityType, entityId] = entityMatch;
        const data = await supabaseApiService.getCommunications(entityId, entityType as 'lead' | 'customer');
        return data as T;
      } else {
        // Default to all communications
        const data = await supabaseApiService.getAllCommunications();
        return data as T;
      }
    }

    // Default fallback
    throw new Error(`Endpoint ${endpoint} not implemented in Supabase migration`);
  } catch (error) {
    console.error(`GET ${endpoint} failed:`, error);
    throw error;
  }
};

const post = async <T = unknown>(endpoint: string, data: unknown): Promise<T> => {
  try {
    console.log(`Legacy API POST request to: ${endpoint} with data:`, data);

    // Route different endpoints to appropriate Supabase functions
    if (endpoint.includes('/api/auth/login')) {
      // This should be handled by authService, but keeping for compatibility
      throw new Error('Use authService.login() instead of api.post for login');
    }

    if (endpoint.includes('/api/leads')) {
      const result = await supabaseApiService.createLead(data as any);
      return result as T;
    }

    if (endpoint.includes('/api/customers') && !endpoint.includes('/renewal-history')) {
      const result = await supabaseApiService.createCustomer(data as any);
      return result as T;
    }

    if (endpoint.includes('/renewal-history')) {
      // Extract customer ID from endpoint like /api/customers/:customerId/renewal-history
      const customerMatch = endpoint.match(/\/api\/customers\/([^\/]+)\/renewal-history/);
      if (customerMatch) {
        const customerId = customerMatch[1];
        const result = await supabaseApiService.addRenewalHistory(customerId, data as any);
        return result as T;
      }
      throw new Error('Invalid renewal history endpoint format');
    }

    if (endpoint.includes('/api/communications')) {
      const result = await supabaseApiService.createCommunication(data as any);
      return result as T;
    }

    if (endpoint.includes('/api/follow-ups')) {
      const result = await supabaseApiService.createFollowUp(data as any);
      return result as T;
    }

    // Default fallback
    throw new Error(`Endpoint ${endpoint} not implemented in Supabase migration`);
  } catch (error) {
    console.error(`POST ${endpoint} failed:`, error);
    throw error;
  }
};

const put = async <T = unknown>(endpoint: string, data: unknown): Promise<T | null> => {
  try {
    console.log(`Legacy API PUT request to: ${endpoint} with data:`, data);

    // Extract ID from endpoint for updates
    const leadMatch = endpoint.match(/\/api\/leads\/([^\/]+)/);
    const customerMatch = endpoint.match(/\/api\/customers\/([^\/]+)/);
    const followUpMatch = endpoint.match(/\/api\/follow-ups\/([^\/]+)/);

    if (leadMatch) {
      const result = await supabaseApiService.updateLead(leadMatch[1], data as any);
      return result as T;
    }

    if (customerMatch) {
      const result = await supabaseApiService.updateCustomer(customerMatch[1], data as any);
      return result as T;
    }

    if (followUpMatch) {
      const result = await supabaseApiService.updateFollowUp(followUpMatch[1], data as any);
      return result as T;
    }

    // Default fallback
    throw new Error(`Endpoint ${endpoint} not implemented in Supabase migration`);
  } catch (error) {
    console.error(`PUT ${endpoint} failed:`, error);
    throw error;
  }
};

const del = async <T = unknown>(endpoint: string): Promise<T | null> => {
  try {
    console.log(`Legacy API DELETE request to: ${endpoint}`);

    // Extract ID from endpoint for deletions
    const leadMatch = endpoint.match(/\/api\/leads\/([^\/]+)/);
    const customerMatch = endpoint.match(/\/api\/customers\/([^\/]+)/);
    const followUpMatch = endpoint.match(/\/api\/follow-ups\/([^\/]+)/);

    if (leadMatch) {
      await supabaseApiService.deleteLead(leadMatch[1]);
      return null;
    }

    if (customerMatch) {
      await supabaseApiService.deleteCustomer(customerMatch[1]);
      return null;
    }

    if (followUpMatch) {
      await supabaseApiService.deleteFollowUp(followUpMatch[1]);
      return null;
    }

    // Default fallback
    throw new Error(`Endpoint ${endpoint} not implemented in Supabase migration`);
  } catch (error) {
    console.error(`DELETE ${endpoint} failed:`, error);
    throw error;
  }
};

export const api = {
  get,
  post,
  put,
  delete: del, // 'delete' is a reserved keyword, so 'del' is a good choice for the function name
};

// Legacy API wrapper - now routes to Supabase
// All existing code using api.get(), api.post(), etc. will continue to work
// but will use Supabase backend instead of the old Express server