// API Service Layer for Supabase CRM
import { supabase } from './config'
import type { Database } from './config'

type Lead = Database['public']['Tables']['leads']['Row']
type Customer = Database['public']['Tables']['customers']['Row']
type ServiceType = Database['public']['Enums']['service_type']

class ApiService {
  // ==================== HELPER FUNCTIONS ====================
  
  async getUserByEmail(email: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single()
      
      if (error) {
        console.error('Error finding user by email:', error)
        return null
      }
      
      return data?.id || null
    } catch (error) {
      console.error('Error in getUserByEmail:', error)
      return null
    }
  }

  // ==================== LEADS ====================
  
  async getLeads(filters?: {
    status?: string
    assignedTo?: string
    serviceType?: string
    search?: string
    adminId?: string
  }) {
    let query = supabase
      .from('leads')
      .select(`
        *,
        lead_service_types (service_type),
        assigned_user:assigned_to (id, name, email),
        created_user:created_by (id, name, email),
        follow_ups (
          id,
          date,
          notes,
          next_call_date,
          created_by,
          created_at
        )
      `)

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }

    if (filters?.assignedTo) {
      query = query.eq('assigned_to', filters.assignedTo)
    }

    if (filters?.adminId) {
      query = query.or(`created_by.eq.${filters.adminId},assigned_to.eq.${filters.adminId}`)
    }

    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,mobile.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order('created_at', { ascending: false })

    if (error) throw error

    // Transform data to match frontend expectations
      const transformedData = data?.map(lead => ({
      ...lead,
      email: (lead as any).email || '',
      serviceTypes: lead.lead_service_types?.map((st: any) => st.service_type) || [],
      assignedTo: lead.assigned_to,
      createdBy: lead.created_by,
      createdAt: new Date(lead.created_at),
        aum: (lead as any).total_investment,
        lead_status: lead.lead_status,
        lastWebinarDate: lead.last_webinar_date ? new Date(lead.last_webinar_date) : undefined,
        leadSource: lead.lead_source,
        referredBy: lead.referred_by,
        followUps: lead.follow_ups?.map((fu: any) => ({
          id: fu.id,
          date: new Date(fu.date),
          notes: fu.notes,
          nextCallDate: new Date(fu.next_call_date),
          createdBy: fu.created_by,
          leadId: lead.id,
          customerId: undefined
        })) || [],
        communicationHistory: [] // Will be populated separately if needed
      })) || []

      console.log('Transformed leads data:', transformedData)

    // Filter by service type if specified
    if (filters?.serviceType) {
      const filteredData = transformedData.filter(lead =>
        lead.serviceTypes.includes(filters.serviceType)
      )
      return filteredData
    }

    return transformedData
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
      console.log('Creating lead with data:', leadData)

      // Handle assignedTo - could be email or user ID
      let assignedToId: string | null = null
      if (leadData.assignedTo && leadData.assignedTo.trim() !== '') {
        // Check if it's an email (contains @) or a UUID
        if (leadData.assignedTo.includes('@')) {
          // It's an email, convert to user ID
          assignedToId = await this.getUserByEmail(leadData.assignedTo)
          if (!assignedToId) {
            throw new Error(`User with email "${leadData.assignedTo}" not found. Please check the email address.`)
          }
        } else {
          // It's already a user ID (UUID), use it directly
          assignedToId = leadData.assignedTo
        }
      } else {
        // If assignedTo is empty, use the current user's ID
        const currentUser = (await supabase.auth.getUser()).data.user
        assignedToId = currentUser?.id || null
      }

      // Check for duplicate leads before creation
      const { data: duplicateCheck, error: duplicateError } = await supabase
        .rpc('check_duplicate_leads_v2', {
          email_param: leadData.email && leadData.email.trim() !== '' ? leadData.email : null,
          mobile_param: leadData.mobile
        })

      if (duplicateError) {
        console.error('Error checking for duplicates:', duplicateError)
        throw duplicateError
      }

      if (duplicateCheck && duplicateCheck.length > 0) {
        const duplicate = duplicateCheck[0]
        const duplicateType = duplicate.duplicate_type
        const existingName = duplicate.existing_name
        const createdDate = new Date(duplicate.existing_created_at).toLocaleDateString()

        if (duplicateType === 'email') {
          throw new Error(`A lead with email "${leadData.email}" already exists (${existingName}, created on ${createdDate}). Please use a different email address.`)
        } else if (duplicateType === 'mobile') {
          throw new Error(`A lead with mobile number "${leadData.mobile}" already exists (${existingName}, created on ${createdDate}). Please use a different mobile number.`)
        }
      }

      const { data: lead, error: leadError } = await supabase
        .from('leads')
        .insert({
          name: leadData.name,
          email: leadData.email && leadData.email.trim() !== '' ? leadData.email : null,
          mobile: leadData.mobile,
          city: leadData.city,
          status: leadData.status || 'new',
          lead_status: leadData.leadStatus || 'not_contacted',
          assigned_to: assignedToId,
          total_investment: leadData.aum,
          company: leadData.company,
          lead_source: leadData.leadSource,
          referred_by: leadData.referredBy,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (leadError) {
        // Handle unique constraint violations with user-friendly messages
        if (leadError.code === '23505') { // Unique constraint violation
          if (leadError.message.includes('unique_leads_email')) {
            throw new Error(`A lead with email "${leadData.email}" already exists. Please use a different email address.`)
          } else if (leadError.message.includes('unique_leads_mobile')) {
            throw new Error(`A lead with mobile number "${leadData.mobile}" already exists. Please use a different mobile number.`)
          }
        }
        throw leadError
      }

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

  async updateLead(leadId: string, updates: any) {
    try {
      console.log('Updating lead with ID:', leadId, 'Updates:', updates)

      // Extract serviceTypes for separate handling
      const { serviceTypes, ...leadUpdates } = updates

      // Map frontend field names to database column names
      const dbUpdates: any = {}
      if (leadUpdates.name !== undefined) dbUpdates.name = leadUpdates.name
      if (leadUpdates.email !== undefined) dbUpdates.email = leadUpdates.email
      if (leadUpdates.mobile !== undefined) dbUpdates.mobile = leadUpdates.mobile
      if (leadUpdates.city !== undefined) dbUpdates.city = leadUpdates.city
      if (leadUpdates.status !== undefined) dbUpdates.status = leadUpdates.status
      if (leadUpdates.lead_status !== undefined) dbUpdates.lead_status = leadUpdates.lead_status
      if (leadUpdates.assignedTo !== undefined) dbUpdates.assigned_to = leadUpdates.assignedTo
      if (leadUpdates.createdBy !== undefined) dbUpdates.created_by = leadUpdates.createdBy
      if (leadUpdates.aum !== undefined) dbUpdates.total_investment = leadUpdates.aum
      if (leadUpdates.company !== undefined) dbUpdates.company = leadUpdates.company
      if (leadUpdates.leadSource !== undefined) dbUpdates.lead_source = leadUpdates.leadSource
      if (leadUpdates.referredBy !== undefined) dbUpdates.referred_by = leadUpdates.referredBy
      if (leadUpdates.lastWebinarDate !== undefined) dbUpdates.last_webinar_date = leadUpdates.lastWebinarDate

      // Update the main lead record
      const { data: leadData, error: leadError } = await supabase
        .from('leads')
        .update(dbUpdates)
        .eq('id', leadId)
        .select()
        .single()

      if (leadError) throw leadError

      // Handle service types if provided
      if (serviceTypes !== undefined) {
        // Delete existing service types
        const { error: deleteError } = await supabase
          .from('lead_service_types')
          .delete()
          .eq('lead_id', leadId)

        if (deleteError) throw deleteError

        // Insert new service types
        if (serviceTypes.length > 0) {
          const serviceTypeInserts = serviceTypes.map(serviceType => ({
            lead_id: leadId,
            service_type: serviceType
          }))

          const { error: insertError } = await supabase
            .from('lead_service_types')
            .insert(serviceTypeInserts)

          if (insertError) throw insertError
        }
      }

      // Fetch the complete updated lead with service types
      const { data: completeLeadData, error: fetchError } = await supabase
        .from('leads')
        .select(`
          *,
          lead_service_types(service_type)
        `)
        .eq('id', leadId)
        .single()

      if (fetchError) throw fetchError

      // Transform the data to match frontend expectations
      const transformedLead = {
        ...completeLeadData,
        assignedTo: completeLeadData.assigned_to,
        createdBy: completeLeadData.created_by,
        leadSource: completeLeadData.lead_source,
        referredBy: completeLeadData.referred_by,
        lastWebinarDate: completeLeadData.last_webinar_date,
        serviceTypes: completeLeadData.lead_service_types?.map((st: any) => st.service_type) || [],
        createdAt: new Date(completeLeadData.created_at)
      }

      console.log('Successfully updated lead:', transformedLead)
      return transformedLead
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
        p_lead_id: leadId,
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
    adminId?: string
  }) {
    try {
      let query = supabase
        .from('customers')
        .select(`
          *,
          customer_service_types (service_type),
          assigned_user:assigned_to (id, name, email),
          created_user:created_by (id, name, email),
          lead:lead_id (id, name, email),
          follow_ups (
            id,
            date,
            notes,
            next_call_date,
            created_by,
            created_at
          ),
          renewal_history (
            id,
            date,
            amount,
            status,
            notes,
            next_renewal_date
          ),
          review_history (
            id,
            customer_id,
            review_date,
            review_remarks,
            next_review_date,
            review_status,
            review_type,
            review_score,
            action_items,
            created_by,
            created_at,
            updated_at
          )
        `)

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.assignedTo) {
        query = query.eq('assigned_to', filters.assignedTo)
      }

      if (filters?.adminId) {
        // Get all employees under this admin
        const { data: employees, error: employeeError } = await supabase
          .from('users')
          .select('id')
          .eq('created_by_admin_id', filters.adminId)

        if (employeeError) {
          console.error('Error fetching employees for admin filter:', employeeError)
          // Fallback to just admin filter
          query = query.or(`created_by.eq.${filters.adminId},assigned_to.eq.${filters.adminId}`)
        } else {
          // Include admin + all employees
          const employeeIds = employees.map(emp => emp.id)
          const allRelevantUserIds = [filters.adminId, ...employeeIds]

          console.log(`[Supabase API] Admin filter: ${filters.adminId}, including employees: [${employeeIds.join(', ')}]`)

          // Create OR condition for all relevant user IDs
          const orConditions = allRelevantUserIds.map(userId =>
            `created_by.eq.${userId},assigned_to.eq.${userId}`
          ).join(',')

          query = query.or(orConditions)
        }
      }

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,mobile.ilike.%${filters.search}%`)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error

      // Transform data to match frontend expectations
      const transformedData = data?.map(customer => ({
        ...customer,
        serviceTypes: customer.customer_service_types?.map((st: any) => st.service_type) || [],
        assignedTo: customer.assigned_to,
        createdBy: customer.created_by,
        createdAt: new Date(customer.created_at),
        startDate: new Date(customer.start_date),
        aum: (customer as any).total_investment,
        nextRenewal: customer.next_renewal ? new Date(customer.next_renewal) : undefined,
        nextReview: customer.next_review ? new Date(customer.next_review) : undefined,
        dob: customer.dob ? new Date(customer.dob) : undefined,
        leadId: customer.lead_id,
        paymentType: customer.payment_type,
        paymentStatus: customer.payment_status,
        reviewRemarks: customer.review_remarks,
        batchNo: customer.batch_no,
        engagementFlags: customer.engagement_flags || { welcomeEmail: false, community: false, calls: false },
        followUps: customer.follow_ups?.map((fu: any) => ({
          id: fu.id,
          date: new Date(fu.date),
          notes: fu.notes,
          nextCallDate: new Date(fu.next_call_date),
          createdBy: fu.created_by,
          leadId: undefined,
          customerId: customer.id
        })) || [],
        renewalHistory: customer.renewal_history?.map((rh: any) => ({
          id: rh.id,
          date: new Date(rh.date),
          amount: rh.amount,
          status: rh.status,
          notes: rh.notes,
          nextRenewalDate: rh.next_renewal_date ? new Date(rh.next_renewal_date) : undefined
        })) || [],
        reviewHistory: customer.review_history?.map((rh: any) => ({
          id: rh.id,
          customerId: rh.customer_id,
          reviewDate: new Date(rh.review_date),
          reviewRemarks: rh.review_remarks,
          nextReviewDate: rh.next_review_date ? new Date(rh.next_review_date) : undefined,
          reviewStatus: rh.review_status,
          reviewType: rh.review_type,
          reviewScore: rh.review_score,
          actionItems: rh.action_items,
          createdBy: rh.created_by,
          createdAt: new Date(rh.created_at),
          updatedAt: new Date(rh.updated_at)
        })) || [],
        communicationHistory: [] // Will be populated separately if needed
      })) || []

      console.log('Transformed customers data:', transformedData)

      // Filter by service type if specified
      if (filters?.serviceType) {
        return transformedData.filter(customer =>
          customer.serviceTypes.includes(filters.serviceType)
        )
      }

      return transformedData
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
      console.log('Creating customer with data:', customerData)

      // Handle assignedTo - could be email or user ID
      let assignedToId: string | null = null
      if (customerData.assignedTo && customerData.assignedTo.trim() !== '') {
        // Check if it's an email (contains @) or a UUID
        if (customerData.assignedTo.includes('@')) {
          // It's an email, convert to user ID
          assignedToId = await this.getUserByEmail(customerData.assignedTo)
          if (!assignedToId) {
            throw new Error(`User with email "${customerData.assignedTo}" not found. Please check the email address.`)
          }
        } else {
          // It's already a user ID (UUID), use it directly
          assignedToId = customerData.assignedTo
        }
      } else {
        // If assignedTo is empty, use the current user's ID
        const currentUser = (await supabase.auth.getUser()).data.user
        assignedToId = currentUser?.id || null
      }

      // Check for duplicate customers before creation
      // Only check for email duplicates if email is provided and not empty
      const emailToCheck = customerData.email && customerData.email.trim() !== '' ? customerData.email : null;
      console.log('Checking for duplicates with email:', emailToCheck, 'mobile:', customerData.mobile);
      
      const { data: duplicateCheck, error: duplicateError } = await supabase
        .rpc('check_duplicate_customers_v2', {
          email_param: emailToCheck,
          mobile_param: customerData.mobile
        })

      if (duplicateError) {
        console.error('Error checking for duplicates:', duplicateError)
        throw duplicateError
      }

      if (duplicateCheck && duplicateCheck.length > 0) {
        const duplicate = duplicateCheck[0]
        const duplicateType = duplicate.duplicate_type
        const existingName = duplicate.existing_name
        const createdDate = new Date(duplicate.existing_created_at).toLocaleDateString()

        if (duplicateType === 'email') {
          throw new Error(`A customer with email "${customerData.email}" already exists (${existingName}, created on ${createdDate}). Please use a different email address.`)
        } else if (duplicateType === 'mobile') {
          throw new Error(`A customer with mobile number "${customerData.mobile}" already exists (${existingName}, created on ${createdDate}). Please use a different mobile number.`)
        }
      }

      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .insert({
          name: customerData.name,
          email: customerData.email,
          mobile: customerData.mobile,
          city: customerData.city,
          status: customerData.status || 'active',
          assigned_to: assignedToId,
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

      if (customerError) {
        // Handle unique constraint violations with user-friendly messages
        if (customerError.code === '23505') { // Unique constraint violation
          if (customerError.message.includes('unique_customers_email')) {
            throw new Error(`A customer with email "${customerData.email}" already exists. Please use a different email address.`)
          } else if (customerError.message.includes('unique_customers_mobile')) {
            throw new Error(`A customer with mobile number "${customerData.mobile}" already exists. Please use a different mobile number.`)
          }
        }
        throw customerError
      }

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

  async updateCustomer(customerId: string, updates: any) {
    try {
      console.log('Supabase API: Updating customer with ID:', customerId, 'Updates:', updates)
      console.log('Supabase API: Service types in updates:', updates.serviceTypes)

      // Extract service types from updates
      const { serviceTypes, ...customerUpdates } = updates
      console.log('Supabase API: Extracted serviceTypes:', serviceTypes)
      console.log('Supabase API: Remaining customerUpdates:', customerUpdates)

      // Handle date conversions - convert Date objects to ISO strings
      const processedUpdates = { ...customerUpdates }

      // Convert Date objects to ISO strings for database storage
      if (processedUpdates.start_date instanceof Date) {
        processedUpdates.start_date = processedUpdates.start_date.toISOString()
      }
      if (processedUpdates.dob instanceof Date) {
        processedUpdates.dob = processedUpdates.dob.toISOString()
      }
      if (processedUpdates.next_renewal instanceof Date) {
        processedUpdates.next_renewal = processedUpdates.next_renewal.toISOString()
      }
      if (processedUpdates.next_review instanceof Date) {
        processedUpdates.next_review = processedUpdates.next_review.toISOString()
      }

      console.log('Supabase API: Processed updates for database:', processedUpdates)

      const { data, error } = await supabase
        .from('customers')
        .update(processedUpdates)
        .eq('id', customerId)
        .select(`
          *,
          customer_service_types (service_type),
          assigned_user:assigned_to (id, name, email),
          created_user:created_by (id, name, email),
          lead:lead_id (id, name, email),
          follow_ups (
            id,
            date,
            notes,
            next_call_date,
            created_by,
            created_at
          ),
          renewal_history (
            id,
            date,
            amount,
            status,
            notes,
            next_renewal_date
          )
        `)
        .single()

      if (error) {
        console.error('Supabase API: Update customer error:', error)
        throw error
      }

      // Handle service types if provided
      console.log('Supabase API: Checking serviceTypes:', serviceTypes, 'undefined?', serviceTypes === undefined)
      if (serviceTypes !== undefined) {
        console.log('Supabase API: Updating service types for customer:', serviceTypes)
        
        // Delete existing service types
        const { error: deleteError } = await supabase
          .from('customer_service_types')
          .delete()
          .eq('customer_id', customerId)

        if (deleteError) {
          console.error('Supabase API: Delete customer service types error:', deleteError)
          throw deleteError
        }

        // Insert new service types
        if (serviceTypes.length > 0) {
          const serviceTypeInserts = serviceTypes.map(serviceType => ({
            customer_id: customerId,
            service_type: serviceType
          }))

          const { error: insertError } = await supabase
            .from('customer_service_types')
            .insert(serviceTypeInserts)

          if (insertError) {
            console.error('Supabase API: Insert customer service types error:', insertError)
            throw insertError
          }
        }
      }

      // Fetch the complete updated customer with service types
      const { data: completeCustomerData, error: fetchError } = await supabase
        .from('customers')
        .select(`
          *,
          customer_service_types (service_type),
          assigned_user:assigned_to (id, name, email),
          created_user:created_by (id, name, email),
          lead:lead_id (id, name, email),
          follow_ups (
            id,
            date,
            notes,
            next_call_date,
            created_by,
            created_at
          ),
          renewal_history (
            id,
            date,
            amount,
            status,
            notes,
            next_renewal_date
          )
        `)
        .eq('id', customerId)
        .single()

      if (fetchError) {
        console.error('Supabase API: Fetch updated customer error:', fetchError)
        throw fetchError
      }

        console.log('Supabase API: Customer updated successfully:', completeCustomerData)
        console.log('Supabase API: Service types in final data:', completeCustomerData.customer_service_types)

      // Transform the response to match frontend expectations
      const transformedCustomer = {
        id: completeCustomerData.id,
        name: completeCustomerData.name,
        email: completeCustomerData.email,
        mobile: completeCustomerData.mobile,
        city: completeCustomerData.city,
        address: completeCustomerData.address,
        status: completeCustomerData.status,
        assignedTo: completeCustomerData.assigned_to,
        assignedToName: completeCustomerData.assigned_user?.name,
        assignedToEmail: completeCustomerData.assigned_user?.email,
        startDate: completeCustomerData.start_date,
        leadId: completeCustomerData.lead_id,
        paymentType: completeCustomerData.payment_type,
        paymentStatus: completeCustomerData.payment_status,
        aum: (completeCustomerData as any).total_investment,
        nextRenewal: completeCustomerData.next_renewal,
        nextReview: completeCustomerData.next_review,
        reviewRemarks: completeCustomerData.review_remarks,
        batchNo: completeCustomerData.batch_no,
        dob: completeCustomerData.dob,
        company: completeCustomerData.company,
        engagementFlags: completeCustomerData.engagement_flags || { welcomeEmail: false, community: false, calls: false },
        serviceTypes: completeCustomerData.customer_service_types?.map((st: any) => st.service_type) || [],
        createdAt: completeCustomerData.created_at,
        createdBy: completeCustomerData.created_by,
        followUps: completeCustomerData.follow_ups?.map((fu: any) => ({
          id: fu.id,
          date: new Date(fu.date),
          notes: fu.notes,
          nextCallDate: new Date(fu.next_call_date),
          createdBy: fu.created_by
        })) || [],
        renewalHistory: completeCustomerData.renewal_history?.map((rh: any) => ({
          id: rh.id,
          date: new Date(rh.date),
          amount: rh.amount,
          status: rh.status,
          notes: rh.notes,
          nextRenewalDate: rh.next_renewal_date ? new Date(rh.next_renewal_date) : undefined
        })) || [],
        communicationHistory: [] // This would need to be fetched separately if needed
      }

      return transformedCustomer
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
      
      console.log('Supabase API: Raw data from database:', data);
      
      // Transform the data to include user names directly and map field names
      const transformedData = data?.map(item => ({
        ...item,
        createdByName: item.created_user?.name || 'Unknown',
        madeByName: item.made_by_user?.name || 'Unknown',
        // Map database field names to frontend field names
        remarkText: item.remark_text,
        remarkType: item.remark_type
      })) || []
      
      console.log('Supabase API: Transformed data:', transformedData);
      
      return transformedData
    } catch (error) {
      console.error('Get communications error:', error)
      throw error
    }
  }

  async getAllCommunications() {
    try {
      const { data, error } = await supabase
        .from('communication_records')
        .select(`
          *,
          created_user:created_by (id, name, email),
          made_by_user:made_by (id, name, email),
          lead:lead_id (id, name),
          customer:customer_id (id, name)
        `)
        .order('date', { ascending: false })

      if (error) {
        console.error('Supabase query error:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Get all communications error:', error)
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
    remarkType?: string
    emailSent?: boolean
  }) {
    try {
      console.log('Supabase API: Creating communication with data:', communicationData);
      console.log('Supabase API: remarkType being saved:', communicationData.remarkType);
      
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
          remark_type: communicationData.remarkType,
          email_sent: communicationData.emailSent,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) throw error
      console.log('Supabase API: Communication created successfully:', data);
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
    date?: string
    notes?: string
    nextCallDate?: string
    leadId?: string
    customerId?: string
  }) {
    try {
      console.log('Supabase API: Creating follow-up with data:', followUpData)

      const { data, error } = await supabase
        .from('follow_ups')
        .insert({
          date: followUpData.date || new Date().toISOString(),
          notes: followUpData.notes,
          next_call_date: followUpData.nextCallDate,
          lead_id: followUpData.leadId,
          customer_id: followUpData.customerId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) {
        console.error('Supabase API: Create follow-up error:', error)
        throw error
      }

      console.log('Supabase API: Follow-up created successfully:', data)

      // Transform the data to match frontend expectations
      const transformedFollowUp = {
        id: data.id,
        date: new Date(data.date),
        notes: data.notes,
        nextCallDate: new Date(data.next_call_date),
        createdBy: data.created_by,
        leadId: data.lead_id,
        customerId: data.customer_id
      }

      return transformedFollowUp
    } catch (error) {
      console.error('Create follow-up error:', error)
      throw error
    }
  }

  async updateFollowUp(followUpId: string, updates: any) {
    try {
      console.log('Supabase API: Updating follow-up with ID:', followUpId, 'Updates:', updates)

      // Map frontend field names to database column names
      const dbUpdates: any = {}
      if (updates.nextCallDate !== undefined) dbUpdates.next_call_date = updates.nextCallDate
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes
      if (updates.date !== undefined) dbUpdates.date = updates.date

      const { data, error } = await supabase
        .from('follow_ups')
        .update(dbUpdates)
        .eq('id', followUpId)
        .select()
        .single()

      if (error) {
        console.error('Supabase API: Update follow-up error:', error)
        throw error
      }

      console.log('Supabase API: Follow-up updated successfully:', data)

      // Transform the data to match frontend expectations
      const transformedFollowUp = {
        id: data.id,
        date: new Date(data.date),
        notes: data.notes,
        nextCallDate: new Date(data.next_call_date),
        createdBy: data.created_by,
        leadId: data.lead_id,
        customerId: data.customer_id
      }

      return transformedFollowUp
    } catch (error) {
      console.error('Update follow-up error:', error)
      throw error
    }
  }

  async deleteFollowUp(followUpId: string) {
    try {
      console.log('Supabase API: Deleting follow-up with ID:', followUpId)

      const { error } = await supabase
        .from('follow_ups')
        .delete()
        .eq('id', followUpId)

      if (error) {
        console.error('Supabase API: Delete follow-up error:', error)
        throw error
      }

      console.log('Supabase API: Follow-up deleted successfully')
    } catch (error) {
      console.error('Delete follow-up error:', error)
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

  async getServiceTypeDistribution(adminId?: string | null) {
    try {
      const user = await supabase.auth.getUser()
      if (!user.data.user) throw new Error('User not authenticated')

      console.log('Getting service type distribution', { adminId, userId: user.data.user.id })

      // Use direct query approach (more reliable than RPC for this use case)
      // Get all data and filter in memory if needed
      const { data: leadTypes, error: leadError } = await supabase
        .from('lead_service_types')
        .select('service_type, leads:leads(created_by, assigned_to)')

      const { data: customerTypes, error: customerError } = await supabase
        .from('customer_service_types')
        .select('service_type, customers:customers(created_by, assigned_to)')

      if (leadError) {
        console.error('Error fetching lead service types:', leadError)
        throw leadError
      }

      if (customerError) {
        console.error('Error fetching customer service types:', customerError)
        throw customerError
      }

      console.log('Raw data fetched:', {
        leadTypes: leadTypes?.length || 0,
        customerTypes: customerTypes?.length || 0
      })

      // Filter and aggregate the data
      let filteredLeadTypes = leadTypes || []
      let filteredCustomerTypes = customerTypes || []

      // Apply admin filtering if adminId is provided
      if (adminId) {
        console.log('Applying admin filter for:', adminId)
        filteredLeadTypes = filteredLeadTypes.filter((item: any) => {
          const l = (item as any).leads
          return l && (l.created_by === adminId || l.assigned_to === adminId)
        })

        filteredCustomerTypes = filteredCustomerTypes.filter((item: any) => {
          const c = (item as any).customers
          return c && (c.created_by === adminId || c.assigned_to === adminId)
        })

        console.log('Filtered data:', {
          leadTypes: filteredLeadTypes.length,
          customerTypes: filteredCustomerTypes.length
        })
      }

      const allTypes = [...filteredLeadTypes, ...filteredCustomerTypes]
      const distribution = allTypes.reduce((acc, item) => {
        if (item.service_type) {
          acc[item.service_type] = (acc[item.service_type] || 0) + 1
        }
        return acc
      }, {} as Record<string, number>)

      // Convert to expected format
      const result = Object.entries(distribution)
        .map(([serviceType, count]) => ({
          serviceType,
          count
        }))
        .sort((a, b) => b.count - a.count) // Sort by count descending

      console.log('Service type distribution result:', result)
      return result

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

  // ==================== RENEWAL HISTORY ====================

  async addRenewalHistory(customerId: string, renewalData: {
    amount?: number
    status: string
    notes?: string
    nextRenewalDate: Date
  }) {
    try {
      console.log('Adding renewal history for customer:', customerId, renewalData)

      // Insert renewal history entry
      const { data: renewalEntry, error: renewalError } = await supabase
        .from('renewal_history')
        .insert({
          customer_id: customerId,
          amount: renewalData.amount,
          status: renewalData.status,
          notes: renewalData.notes,
          next_renewal_date: renewalData.nextRenewalDate.toISOString(),
          date: new Date().toISOString()
        })
        .select()
        .single()

      if (renewalError) throw renewalError

      // Update customer's next_renewal date
      const { error: updateError } = await supabase
        .from('customers')
        .update({ next_renewal: renewalData.nextRenewalDate.toISOString() })
        .eq('id', customerId)

      if (updateError) throw updateError

      // Return the renewal entry in the expected format
      return {
        id: renewalEntry.id,
        date: new Date(renewalEntry.date),
        amount: renewalEntry.amount,
        status: renewalEntry.status,
        notes: renewalEntry.notes,
        nextRenewalDate: renewalEntry.next_renewal_date ? new Date(renewalEntry.next_renewal_date) : undefined
      }
    } catch (error) {
      console.error('Add renewal history error:', error)
      throw error
    }
  }

  // ==================== PROFILE MANAGEMENT ====================

  async getUserProfile(userId: string) {
    try {
      console.log('Supabase API: Getting user profile for ID:', userId)

      const { data, error } = await supabase
        .from('users')
        .select(`
          *,
          created_by_admin:created_by_admin_id (id, name, email)
        `)
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Supabase API: Get user profile error:', error)
        throw error
      }

      console.log('Supabase API: User profile retrieved:', data)

      // Transform the response to match frontend expectations
      const transformedProfile = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        position: data.position,
        logoUrl: data.logo_url,
        gmailConnected: data.gmail_connected,
        createdAt: data.created_at,
        createdByAdminId: data.created_by_admin_id,
        createdByAdmin: data.created_by_admin,
        employeeCreationLimit: data.employee_creation_limit,
        permissions: data.permissions,
        serviceTypeAccess: data.service_type_access
      }

      return transformedProfile
    } catch (error) {
      console.error('Get user profile error:', error)
      throw error
    }
  }

  async updateUserProfile(userId: string, updates: any) {
    try {
      console.log('Supabase API: Updating user profile for ID:', userId, 'Updates:', updates)

      // Handle logo upload if provided
      let logoUrl = updates.logoUrl
      if (updates.logoFile) {
        console.log('Uploading new logo file...')
        logoUrl = await this.uploadLogo(updates.logoFile, userId)
        console.log('Logo uploaded successfully:', logoUrl)
      }

      // Prepare updates for database
      const dbUpdates: any = {}
      if (updates.name !== undefined) dbUpdates.name = updates.name
      if (updates.email !== undefined) dbUpdates.email = updates.email
      if (updates.position !== undefined) dbUpdates.position = updates.position
      if (logoUrl !== undefined) dbUpdates.logo_url = logoUrl

      console.log('Database updates:', dbUpdates)

      const { data, error } = await supabase
        .from('users')
        .update(dbUpdates)
        .eq('id', userId)
        .select(`
          *,
          created_by_admin:created_by_admin_id (id, name, email)
        `)
        .single()

      if (error) {
        console.error('Supabase API: Update user profile error:', error)
        throw error
      }

      console.log('Supabase API: User profile updated:', data)

      // Transform the response to match frontend expectations
      const transformedProfile = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        position: data.position,
        logoUrl: data.logo_url,
        gmailConnected: data.gmail_connected,
        createdAt: data.created_at,
        createdByAdminId: data.created_by_admin_id,
        createdByAdmin: data.created_by_admin,
        employeeCreationLimit: data.employee_creation_limit,
        permissions: data.permissions,
        serviceTypeAccess: data.service_type_access
      }

      return transformedProfile
    } catch (error) {
      console.error('Update user profile error:', error)
      throw error
    }
  }

  async uploadLogo(file: File, userId: string): Promise<string> {
    try {
      console.log('Uploading logo for user:', userId)

      // Create a unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}-${Date.now()}.${fileExt}`
      const filePath = `logos/${fileName}`

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from('logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (error) {
        console.error('Logo upload error:', error)
        throw error
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('logos')
        .getPublicUrl(filePath)

      console.log('Logo uploaded successfully:', publicUrl)
      return publicUrl
    } catch (error) {
      console.error('Upload logo error:', error)
      throw error
    }
  }

  // ==================== EMPLOYEE STATISTICS ====================

  async getEmployeeStats(adminId?: string) {
    try {
      console.log('Supabase API: Getting employee stats for admin:', adminId)

      // Get all employees under the admin
      let employeeQuery = supabase
        .from('users')
        .select(`
          id,
          name,
          role,
          created_by_admin_id
        `)
        .in('role', ['employee', 'relationship_manager', 'operations_executive', 'accountant', 'senior_sales_manager', 'junior_sales_manager', 'manager', 'executive'])

      if (adminId) {
        employeeQuery = employeeQuery.eq('created_by_admin_id', adminId)
      }

      const { data: employees, error: employeesError } = await employeeQuery

      if (employeesError) {
        console.error('Supabase API: Get employees error:', employeesError)
        throw employeesError
      }

      if (!employees || employees.length === 0) {
        return []
      }

      const employeeIds = employees.map(emp => emp.id)

      // Get leads count for each employee
      const { data: leadsData, error: leadsError } = await supabase
        .from('leads')
        .select('created_by, assigned_to')
        .or(`created_by.in.(${employeeIds.join(',')}),assigned_to.in.(${employeeIds.join(',')})`)

      if (leadsError) {
        console.error('Supabase API: Get leads error:', leadsError)
        throw leadsError
      }

      // Get customers count for each employee
      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('created_by, assigned_to')
        .or(`created_by.in.(${employeeIds.join(',')}),assigned_to.in.(${employeeIds.join(',')})`)

      if (customersError) {
        console.error('Supabase API: Get customers error:', customersError)
        throw customersError
      }

      // Calculate stats for each employee
      const employeeStats = employees.map(employee => {
        const employeeId = employee.id

        // Count leads (created by OR assigned to)
        const leadsCount = leadsData?.filter(lead => 
          lead.created_by === employeeId || lead.assigned_to === employeeId
        ).length || 0

        // Count customers (created by OR assigned to)
        const customersCount = customersData?.filter(customer => 
          customer.created_by === employeeId || customer.assigned_to === employeeId
        ).length || 0

        return {
          id: employee.id,
          name: employee.name,
          role: employee.role,
          leadsCount,
          customersCount
        }
      })

      console.log('Supabase API: Employee stats retrieved:', employeeStats)
      return employeeStats
    } catch (error) {
      console.error('Get employee stats error:', error)
      throw error
    }
  }

  // ==================== ADMIN STATISTICS ====================

  async getAdminStats() {
    try {
      console.log('Supabase API: Getting admin stats')

      // Get all admins
      const { data: admins, error: adminsError } = await supabase
        .from('users')
        .select(`
          id,
          name,
          role,
          created_at
        `)
        .eq('role', 'admin')

      if (adminsError) {
        console.error('Supabase API: Get admins error:', adminsError)
        throw adminsError
      }

      if (!admins || admins.length === 0) {
        return []
      }

      const adminIds = admins.map(admin => admin.id)

      // Get leads count for each admin (created by OR assigned to)
      const { data: leadsData, error: leadsError } = await supabase
        .from('leads')
        .select('created_by, assigned_to')
        .or(`created_by.in.(${adminIds.join(',')}),assigned_to.in.(${adminIds.join(',')})`)

      if (leadsError) {
        console.error('Supabase API: Get leads error:', leadsError)
        throw leadsError
      }

      // Get customers count for each admin (created by OR assigned to)
      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('created_by, assigned_to')
        .or(`created_by.in.(${adminIds.join(',')}),assigned_to.in.(${adminIds.join(',')})`)

      if (customersError) {
        console.error('Supabase API: Get customers error:', customersError)
        throw customersError
      }

      // Calculate stats for each admin
      const adminStats = admins.map(admin => {
        const adminId = admin.id

        // Count leads (created by OR assigned to)
        const leadsCount = leadsData?.filter(lead => 
          lead.created_by === adminId || lead.assigned_to === adminId
        ).length || 0

        // Count customers (created by OR assigned to)
        const customersCount = customersData?.filter(customer => 
          customer.created_by === adminId || customer.assigned_to === adminId
        ).length || 0

        return {
          id: admin.id,
          name: admin.name,
          role: admin.role,
          leadsCount,
          customersCount
        }
      })

      console.log('Supabase API: Admin stats retrieved:', adminStats)
      return adminStats
    } catch (error) {
      console.error('Get admin stats error:', error)
      throw error
    }
  }
}

export const apiService = new ApiService()
export default apiService
