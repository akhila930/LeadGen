// Supabase Configuration
// Add this to your project

import { createClient } from '@supabase/supabase-js'

// Environment variables - add these to your .env file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Client for frontend (browser)
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Admin client for backend operations (server-side only)
export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null

// Database types (auto-generated from Supabase)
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
          lead_source: 'walk_in' | 'reference' | null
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
          lead_source?: 'walk_in' | 'reference' | null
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
          lead_source?: 'walk_in' | 'reference' | null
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
      // Add other table types as needed...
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
