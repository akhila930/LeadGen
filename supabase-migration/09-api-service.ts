// API Service Layer for Supabase CRM
// Replace your existing API calls with these

import { supabase } from './supabase-config'
import type { Database } from './supabase-config'

type Lead = Database['public']['Tables']['leads']['Row']
type Customer = Database['public']['Tables']['customers']['Row']
type FollowUp = Database['public']['Tables']['follow_ups']['Row']
type CommunicationRecord = Database['public']['Tables']['communication_records']['Row']
type ServiceType = Database['public']['Enums']['service_type']

class ApiService {
  // ==================== LEADS ====================
  
  async getLeads(filters?: {
    status?: string
    assignedTo?: string
    serviceType?: string
    search?: string
  }) {
    try {
      let query = supabase
        .from('leads')
        .select(`
          *,
          lead_service_types (service_type),
          assigned_user:assigned_to (id, name, email),
          created_user:created_by (id, name, email)
        `)

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.assignedTo) {
        query = query.eq('assigned_to', filters.assignedTo)
      }

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,mobile.ilike.%${filters.search}%`)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error

      // Filter by service type if specified
      if (filters?.serviceType) {
        return data.filter(lead => 
          lead.lead_service_types.some((st: any) => st.service_type === filters.serviceType)
        )
      }

      return data
    } catch (error) {
      console.error('Get leads error:', error)
      throw error
    }
  }

  async createLead(leadData: {
    name: string
    email: string
    mobile: string
    city: string
    status?: string
    leadStatus?: string
    assignedTo?: string
    aum?: number
    company?: string
    leadSource?: string
    referredBy?: string
    serviceTypes: ServiceType[]
  }) {
    try {
      const { data: lead, error: leadError } = await supabase
        .from('leads')
        .insert({
          name: leadData.name,
          email: leadData.email,
          mobile: leadData.mobile,
          city: leadData.city,
          status: leadData.status || 'new',
          lead_status: leadData.leadStatus || 'not_contacted',
          assigned_to: leadData.assignedTo,
          total_investment: leadData.aum,
          company: leadData.company,
          lead_source: leadData.leadSource,
          referred_by: leadData.referredBy,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (leadError) throw leadError

      // Add service types
      if (leadData.serviceTypes.length > 0) {
        const serviceTypeInserts = leadData.serviceTypes.map(serviceType => ({
          lead_id: lead.id,
          service_type: serviceType
        }))

        const { error: serviceTypeError } = await supabase
          .from('lead_service_types')
          .insert(serviceTypeInserts)

        if (serviceTypeError) throw serviceTypeError
      }

      return lead
    } catch (error) {
      console.error('Create lead error:', error)
      throw error
    }
  }

  async updateLead(leadId: string, updates: Partial<Lead>) {
    try {
      const { data, error } = await supabase
        .from('leads')
        .update(updates)
        .eq('id', leadId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Update lead error:', error)
      throw error
    }
  }

  async deleteLead(leadId: string) {
    try {
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', leadId)

      if (error) throw error
    } catch (error) {
      console.error('Delete lead error:', error)
      throw error
    }
  }

  async convertLeadToCustomer(leadId: string, customerData: any, serviceTypes: ServiceType[]) {
    try {
      const { data, error } = await supabase.rpc('convert_lead_to_customer', {
        lead_id: leadId,
        customer_data: customerData,
        service_types: serviceTypes
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Convert lead to customer error:', error)
      throw error
    }
  }

  // ==================== CUSTOMERS ====================

  async getCustomers(filters?: {
    status?: string
    assignedTo?: string
    serviceType?: string
    search?: string
  }) {
    try {
      let query = supabase
        .from('customers')
        .select(`
          *,
          customer_service_types (service_type),
          assigned_user:assigned_to (id, name, email),
          created_user:created_by (id, name, email),
          lead:lead_id (id, name, email)
        `)

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.assignedTo) {
        query = query.eq('assigned_to', filters.assignedTo)
      }

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,mobile.ilike.%${filters.search}%`)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error

      // Filter by service type if specified
      if (filters?.serviceType) {
        return data.filter(customer => 
          customer.customer_service_types.some((st: any) => st.service_type === filters.serviceType)
        )
      }

      return data
    } catch (error) {
      console.error('Get customers error:', error)
      throw error
    }
  }

  async createCustomer(customerData: {
    name: string
    email: string
    mobile: string
    city: string
    status?: string
    assignedTo?: string
    startDate?: string
    leadId?: string
    paymentType?: string
    paymentStatus?: string
    aum?: number
    nextRenewal?: string
    nextReview?: string
    reviewRemarks?: string
    batchNo?: string
    dob?: string
    address?: string
    company?: string
    engagementFlags?: any
    serviceTypes: ServiceType[]
  }) {
    try {
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .insert({
          name: customerData.name,
          email: customerData.email,
          mobile: customerData.mobile,
          city: customerData.city,
          status: customerData.status || 'active',
          assigned_to: customerData.assignedTo,
          start_date: customerData.startDate,
          lead_id: customerData.leadId,
          payment_type: customerData.paymentType,
          payment_status: customerData.paymentStatus,
          total_investment: customerData.aum,
          next_renewal: customerData.nextRenewal,
          next_review: customerData.nextReview,
          review_remarks: customerData.reviewRemarks,
          batch_no: customerData.batchNo,
          dob: customerData.dob,
          address: customerData.address,
          company: customerData.company,
          engagement_flags: customerData.engagementFlags || { welcomeEmail: false, community: false, calls: false },
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (customerError) throw customerError

      // Add service types
      if (customerData.serviceTypes.length > 0) {
        const serviceTypeInserts = customerData.serviceTypes.map(serviceType => ({
          customer_id: customer.id,
          service_type: serviceType
        }))

        const { error: serviceTypeError } = await supabase
          .from('customer_service_types')
          .insert(serviceTypeInserts)

        if (serviceTypeError) throw serviceTypeError
      }

      return customer
    } catch (error) {
      console.error('Create customer error:', error)
      throw error
    }
  }

  async updateCustomer(customerId: string, updates: Partial<Customer>) {
    try {
      const { data, error } = await supabase
        .from('customers')
        .update(updates)
        .eq('id', customerId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Update customer error:', error)
      throw error
    }
  }

  async deleteCustomer(customerId: string) {
    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', customerId)

      if (error) throw error
    } catch (error) {
      console.error('Delete customer error:', error)
      throw error
    }
  }

  // ==================== COMMUNICATIONS ====================

  async getCommunications(entityId: string, entityType: 'lead' | 'customer') {
    try {
      const { data, error } = await supabase
        .from('communication_records')
        .select(`
          *,
          created_user:created_by (id, name, email),
          made_by_user:made_by (id, name, email)
        `)
        .eq(entityType === 'lead' ? 'lead_id' : 'customer_id', entityId)
        .order('date', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get communications error:', error)
      throw error
    }
  }

  async createCommunication(communicationData: {
    leadId?: string
    customerId?: string
    type: string
    date?: string
    notes?: string
    duration?: number
    recordingUrl?: string
    madeBy?: string
    emailSubject?: string
    emailBody?: string
    remarkText?: string
    emailSent?: boolean
  }) {
    try {
      const { data, error } = await supabase
        .from('communication_records')
        .insert({
          lead_id: communicationData.leadId,
          customer_id: communicationData.customerId,
          type: communicationData.type,
          date: communicationData.date || new Date().toISOString(),
          notes: communicationData.notes,
          duration: communicationData.duration,
          recording_url: communicationData.recordingUrl,
          made_by: communicationData.madeBy,
          email_subject: communicationData.emailSubject,
          email_body: communicationData.emailBody,
          remark_text: communicationData.remarkText,
          email_sent: communicationData.emailSent,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Create communication error:', error)
      throw error
    }
  }

  // ==================== FOLLOW-UPS ====================

  async getFollowUps(filters?: {
    entityId?: string
    entityType?: 'lead' | 'customer'
    isCompleted?: boolean
    upcoming?: boolean
  }) {
    try {
      let query = supabase
        .from('follow_ups')
        .select(`
          *,
          lead:lead_id (id, name, email),
          customer:customer_id (id, name, email),
          created_user:created_by (id, name, email)
        `)

      if (filters?.entityId && filters?.entityType) {
        query = query.eq(filters.entityType === 'lead' ? 'lead_id' : 'customer_id', filters.entityId)
      }

      if (filters?.isCompleted !== undefined) {
        query = query.eq('is_completed', filters.isCompleted)
      }

      if (filters?.upcoming) {
        query = query.lte('date', new Date().toISOString())
      }

      const { data, error } = await query.order('date', { ascending: true })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get follow-ups error:', error)
      throw error
    }
  }

  async createFollowUp(followUpData: {
    date: string
    notes?: string
    nextCallDate?: string
    leadId?: string
    customerId?: string
  }) {
    try {
      const { data, error } = await supabase
        .from('follow_ups')
        .insert({
          date: followUpData.date,
          notes: followUpData.notes,
          next_call_date: followUpData.nextCallDate,
          lead_id: followUpData.leadId,
          customer_id: followUpData.customerId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Create follow-up error:', error)
      throw error
    }
  }

  async updateFollowUp(followUpId: string, updates: Partial<FollowUp>) {
    try {
      const { data, error } = await supabase
        .from('follow_ups')
        .update(updates)
        .eq('id', followUpId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Update follow-up error:', error)
      throw error
    }
  }

  // ==================== DASHBOARD ====================

  async getDashboardStats() {
    try {
      const user = await supabase.auth.getUser()
      if (!user.data.user) throw new Error('User not authenticated')

      const { data, error } = await supabase.rpc('get_dashboard_stats', {
        user_id: user.data.user.id
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get dashboard stats error:', error)
      throw error
    }
  }

  async getServiceTypeDistribution() {
    try {
      const user = await supabase.auth.getUser()
      if (!user.data.user) throw new Error('User not authenticated')

      const { data, error } = await supabase.rpc('get_service_type_distribution', {
        user_id: user.data.user.id
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get service type distribution error:', error)
      throw error
    }
  }

  // ==================== USERS ====================

  async getUsers() {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get users error:', error)
      throw error
    }
  }

  // ==================== SERVICE TYPES ====================

  async getServiceTypes() {
    try {
      const { data, error } = await supabase
        .from('service_types')
        .select('*')
        .eq('is_active', true)
        .order('display_name')

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get service types error:', error)
      throw error
    }
  }
}

export const apiService = new ApiService()
export default apiService
