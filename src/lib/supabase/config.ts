// Supabase Configuration
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Client for frontend (browser) - Single instance to prevent conflicts
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Disable to prevent URL conflicts on localhost
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    storageKey: 'crm-supabase-auth-token',
    debug: false, // Disable verbose debug to reduce lock chatter
    flowType: 'pkce'
  },
  global: {
    headers: {
      'X-Client-Info': 'crm-app'
    }
  },
  // Add realtime configuration to prevent connection issues
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
})

// Debug logging will be handled by the main auth slice to avoid multiple listeners

// Database types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          role: 'developer' | 'admin' | 'employee' | 'relationship_manager' | 'operations_executive' | 'accountant' | 'senior_sales_manager' | 'junior_sales_manager' | 'manager' | 'executive'
          position: string | null
          created_at: string
          updated_at: string
          created_by_admin_id: string | null
          employee_creation_limit: number | null
          logo_url: string | null
          google_id: string | null
          permissions: any
          gmail_connected: boolean
          service_type_access: ('training' | 'wealth' | 'equity' | 'insurance' | 'mutual_funds' | 'PMS' | 'AIF' | 'others')[]
        }
        Insert: {
          id: string
          name: string
          email: string
          role?: 'developer' | 'admin' | 'employee' | 'relationship_manager' | 'operations_executive' | 'accountant' | 'senior_sales_manager' | 'junior_sales_manager' | 'manager' | 'executive'
          position?: string | null
          created_by_admin_id?: string | null
          employee_creation_limit?: number | null
          logo_url?: string | null
          google_id?: string | null
          permissions?: any
          gmail_connected?: boolean
          service_type_access?: ('training' | 'wealth' | 'equity' | 'insurance' | 'mutual_funds' | 'PMS' | 'AIF' | 'others')[]
        }
        Update: {
          id?: string
          name?: string
          email?: string
          role?: 'developer' | 'admin' | 'employee' | 'relationship_manager' | 'operations_executive' | 'accountant' | 'senior_sales_manager' | 'junior_sales_manager' | 'manager' | 'executive'
          position?: string | null
          created_by_admin_id?: string | null
          employee_creation_limit?: number | null
          logo_url?: string | null
          google_id?: string | null
          permissions?: any
          gmail_connected?: boolean
          service_type_access?: ('training' | 'wealth' | 'equity' | 'insurance' | 'mutual_funds' | 'PMS' | 'AIF' | 'others')[]
        }
      }
      leads: {
        Row: {
          id: string
          name: string
          email: string
          mobile: string
          city: string
          status: string
          lead_status: 'hot' | 'warm' | 'cold' | 'not_contacted' | null
          assigned_to: string | null
          created_by: string | null
          created_at: string
          updated_at: string
          total_investment: number | null
          company: string | null
          lead_source: string | null
          referred_by: string | null
          last_webinar_date: string | null
        }
        Insert: {
          id?: string
          name: string
          email: string
          mobile: string
          city: string
          status?: string
          lead_status?: 'hot' | 'warm' | 'cold' | 'not_contacted' | null
          assigned_to?: string | null
          created_by?: string | null
          total_investment?: number | null
          company?: string | null
          lead_source?: string | null
          referred_by?: string | null
          last_webinar_date?: string | null
        }
        Update: {
          id?: string
          name?: string
          email?: string
          mobile?: string
          city?: string
          status?: string
          lead_status?: 'hot' | 'warm' | 'cold' | 'not_contacted' | null
          assigned_to?: string | null
          created_by?: string | null
          total_investment?: number | null
          company?: string | null
          lead_source?: string | null
          referred_by?: string | null
          last_webinar_date?: string | null
        }
      }
      customers: {
        Row: {
          id: string
          name: string
          email: string
          mobile: string
          city: string
          status: string
          assigned_to: string | null
          created_by: string | null
          created_at: string
          updated_at: string
          start_date: string | null
          lead_id: string | null
          payment_type: string | null
          payment_status: 'completed' | 'not_completed' | null
          total_investment: number | null
          next_renewal: string | null
          next_review: string | null
          review_remarks: string | null
          batch_no: string | null
          dob: string | null
          address: string | null
          company: string | null
          engagement_flags: any
        }
        Insert: {
          id?: string
          name: string
          email: string
          mobile: string
          city: string
          status?: string
          assigned_to?: string | null
          created_by?: string | null
          start_date?: string | null
          lead_id?: string | null
          payment_type?: string | null
          payment_status?: 'completed' | 'not_completed' | null
          total_investment?: number | null
          next_renewal?: string | null
          next_review?: string | null
          review_remarks?: string | null
          batch_no?: string | null
          dob?: string | null
          address?: string | null
          company?: string | null
          engagement_flags?: any
        }
        Update: {
          id?: string
          name?: string
          email?: string
          mobile?: string
          city?: string
          status?: string
          assigned_to?: string | null
          created_by?: string | null
          start_date?: string | null
          lead_id?: string | null
          payment_type?: string | null
          payment_status?: 'completed' | 'not_completed' | null
          total_investment?: number | null
          next_renewal?: string | null
          next_review?: string | null
          review_remarks?: string | null
          batch_no?: string | null
          dob?: string | null
          address?: string | null
          company?: string | null
          engagement_flags?: any
        }
      }
      communication_records: {
        Row: {
          id: string
          lead_id: string | null
          customer_id: string | null
          type: 'call' | 'email' | 'meeting' | 'other' | 'remark'
          date: string
          notes: string | null
          duration: number | null
          recording_url: string | null
          created_by: string | null
          created_at: string
          updated_at: string
          made_by: string | null
          recording_data: any | null
          email_subject: string | null
          email_body: string | null
          remark_text: string | null
        }
        Insert: {
          id?: string
          lead_id?: string | null
          customer_id?: string | null
          type: 'call' | 'email' | 'meeting' | 'other' | 'remark'
          date?: string
          notes?: string | null
          duration?: number | null
          recording_url?: string | null
          created_by?: string | null
          made_by?: string | null
          recording_data?: any | null
          email_subject?: string | null
          email_body?: string | null
          remark_text?: string | null
        }
        Update: {
          id?: string
          lead_id?: string | null
          customer_id?: string | null
          type?: 'call' | 'email' | 'meeting' | 'other' | 'remark'
          date?: string
          notes?: string | null
          duration?: number | null
          recording_url?: string | null
          created_by?: string | null
          made_by?: string | null
          recording_data?: any | null
          email_subject?: string | null
          email_body?: string | null
          remark_text?: string | null
        }
      }
      follow_ups: {
        Row: {
          id: string
          date: string
          notes: string | null
          next_call_date: string | null
          lead_id: string | null
          customer_id: string | null
          created_by: string | null
          created_at: string
          updated_at: string
          is_completed: boolean
        }
        Insert: {
          id?: string
          date: string
          notes?: string | null
          next_call_date?: string | null
          lead_id?: string | null
          customer_id?: string | null
          created_by?: string | null
          is_completed?: boolean
        }
        Update: {
          id?: string
          date?: string
          notes?: string | null
          next_call_date?: string | null
          lead_id?: string | null
          customer_id?: string | null
          created_by?: string | null
          is_completed?: boolean
        }
      }
      renewal_history: {
        Row: {
          id: string
          customer_id: string
          date: string
          amount: number | null
          status: 'pending' | 'renewed' | 'cancelled' | 'expired'
          notes: string | null
          next_renewal_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          date: string
          amount?: number | null
          status: 'pending' | 'renewed' | 'cancelled' | 'expired'
          notes?: string | null
          next_renewal_date?: string | null
        }
        Update: {
          id?: string
          customer_id?: string
          date?: string
          amount?: number | null
          status?: 'pending' | 'renewed' | 'cancelled' | 'expired'
          notes?: string | null
          next_renewal_date?: string | null
        }
      }
      review_history: {
        Row: {
          id: string
          customer_id: string
          review_date: string
          review_remarks: string | null
          next_review_date: string | null
          review_status: 'completed' | 'scheduled' | 'cancelled' | 'postponed'
          review_type: 'regular' | 'follow_up' | 'annual' | 'quarterly' | 'special'
          review_score: number | null
          action_items: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          review_date: string
          review_remarks?: string | null
          next_review_date?: string | null
          review_status: 'completed' | 'scheduled' | 'cancelled' | 'postponed'
          review_type?: 'regular' | 'follow_up' | 'annual' | 'quarterly' | 'special'
          review_score?: number | null
          action_items?: string | null
          created_by?: string | null
        }
        Update: {
          id?: string
          customer_id?: string
          review_date?: string
          review_remarks?: string | null
          next_review_date?: string | null
          review_status?: 'completed' | 'scheduled' | 'cancelled' | 'postponed'
          review_type?: 'regular' | 'follow_up' | 'annual' | 'quarterly' | 'special'
          review_score?: number | null
          action_items?: string | null
          created_by?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_dashboard_stats: {
        Args: { user_id: string }
        Returns: any
      }
      get_service_type_distribution: {
        Args: { user_id: string }
        Returns: any
      }
      convert_lead_to_customer: {
        Args: {
          lead_id: string
          customer_data: any
          service_types: ('training' | 'wealth' | 'equity' | 'insurance' | 'mutual_funds' | 'PMS' | 'AIF' | 'others')[]
        }
        Returns: string
      }
    }
    Enums: {
      user_role: 'developer' | 'admin' | 'employee' | 'relationship_manager' | 'operations_executive' | 'accountant' | 'senior_sales_manager' | 'junior_sales_manager' | 'manager' | 'executive'
      service_type: 'training' | 'wealth' | 'equity' | 'insurance' | 'mutual_funds' | 'PMS' | 'AIF' | 'others'
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
