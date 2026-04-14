export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      communication_records: {
        Row: {
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          date: string
          duration: number | null
          email_body: string | null
          email_in_reply_to: string | null
          email_message_id: string | null
          email_references: string[] | null
          email_sent: boolean | null
          email_subject: string | null
          id: string
          is_reply: boolean | null
          lead_id: string | null
          made_by: string | null
          notes: string | null
          recording_data: string | null
          recording_url: string | null
          remark_text: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          date?: string
          duration?: number | null
          email_body?: string | null
          email_in_reply_to?: string | null
          email_message_id?: string | null
          email_references?: string[] | null
          email_sent?: boolean | null
          email_subject?: string | null
          id?: string
          is_reply?: boolean | null
          lead_id?: string | null
          made_by?: string | null
          notes?: string | null
          recording_data?: string | null
          recording_url?: string | null
          remark_text?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          date?: string
          duration?: number | null
          email_body?: string | null
          email_in_reply_to?: string | null
          email_message_id?: string | null
          email_references?: string[] | null
          email_sent?: boolean | null
          email_subject?: string | null
          id?: string
          is_reply?: boolean | null
          lead_id?: string | null
          made_by?: string | null
          notes?: string | null
          recording_data?: string | null
          recording_url?: string | null
          remark_text?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "communication_records_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_records_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_records_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_records_made_by_fkey"
            columns: ["made_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_service_types: {
        Row: {
          customer_id: string
          service_type: Database["public"]["Enums"]["service_type"]
        }
        Insert: {
          customer_id: string
          service_type: Database["public"]["Enums"]["service_type"]
        }
        Update: {
          customer_id?: string
          service_type?: Database["public"]["Enums"]["service_type"]
        }
        Relationships: [
          {
            foreignKeyName: "customer_service_types_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          assigned_to: string | null
          total_investment: number | null
          batch_no: string | null
          city: string
          company: string | null
          created_at: string | null
          created_by: string | null
          dob: string | null
          email: string
          engagement_flags: Json | null
          id: string
          lead_id: string | null
          mobile: string
          name: string
          next_renewal: string | null
          next_review: string | null
          payment_status: string | null
          payment_type: string | null
          review_remarks: string | null
          start_date: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          assigned_to?: string | null
          total_investment?: number | null
          batch_no?: string | null
          city: string
          company?: string | null
          created_at?: string | null
          created_by?: string | null
          dob?: string | null
          email: string
          engagement_flags?: Json | null
          id?: string
          lead_id?: string | null
          mobile: string
          name: string
          next_renewal?: string | null
          next_review?: string | null
          payment_status?: string | null
          payment_type?: string | null
          review_remarks?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          assigned_to?: string | null
          total_investment?: number | null
          batch_no?: string | null
          city?: string
          company?: string | null
          created_at?: string | null
          created_by?: string | null
          dob?: string | null
          email?: string
          engagement_flags?: Json | null
          id?: string
          lead_id?: string | null
          mobile?: string
          name?: string
          next_renewal?: string | null
          next_review?: string | null
          payment_status?: string | null
          payment_type?: string | null
          review_remarks?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          date: string
          id: string
          is_completed: boolean | null
          lead_id: string | null
          next_call_date: string | null
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          date?: string
          id?: string
          is_completed?: boolean | null
          lead_id?: string | null
          next_call_date?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          date?: string
          id?: string
          is_completed?: boolean | null
          lead_id?: string | null
          next_call_date?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      google_tokens: {
        Row: {
          access_token: string
          created_at: string | null
          refresh_token: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string | null
          refresh_token: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string | null
          refresh_token?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_service_types: {
        Row: {
          lead_id: string
          service_type: Database["public"]["Enums"]["service_type"]
        }
        Insert: {
          lead_id: string
          service_type: Database["public"]["Enums"]["service_type"]
        }
        Update: {
          lead_id?: string
          service_type?: Database["public"]["Enums"]["service_type"]
        }
        Relationships: [
          {
            foreignKeyName: "lead_service_types_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to: string | null
          total_investment: number | null
          city: string
          company: string | null
          created_at: string | null
          created_by: string | null
          email: string
          id: string
          last_webinar_date: string | null
          lead_source: string | null
          lead_status: string | null
          mobile: string
          name: string
          referred_by: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          total_investment?: number | null
          city: string
          company?: string | null
          created_at?: string | null
          created_by?: string | null
          email: string
          id?: string
          last_webinar_date?: string | null
          lead_source?: string | null
          lead_status?: string | null
          mobile: string
          name: string
          referred_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          total_investment?: number | null
          city?: string
          company?: string | null
          created_at?: string | null
          created_by?: string | null
          email?: string
          id?: string
          last_webinar_date?: string | null
          lead_source?: string | null
          lead_status?: string | null
          mobile?: string
          name?: string
          referred_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      renewal_history: {
        Row: {
          amount: number | null
          created_at: string | null
          customer_id: string | null
          date: string
          id: string
          next_renewal_date: string | null
          notes: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          amount?: number | null
          created_at?: string | null
          customer_id?: string | null
          date?: string
          id?: string
          next_renewal_date?: string | null
          notes?: string | null
          status: string
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          customer_id?: string | null
          date?: string
          id?: string
          next_renewal_date?: string | null
          notes?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "renewal_history_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      service_types: {
        Row: {
          description: string | null
          display_name: string
          id: Database["public"]["Enums"]["service_type"]
          is_active: boolean | null
        }
        Insert: {
          description?: string | null
          display_name: string
          id: Database["public"]["Enums"]["service_type"]
          is_active?: boolean | null
        }
        Update: {
          description?: string | null
          display_name?: string
          id?: Database["public"]["Enums"]["service_type"]
          is_active?: boolean | null
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          created_by_admin_id: string | null
          email: string
          employee_creation_limit: number | null
          gmail_connected: boolean | null
          google_id: string | null
          id: string
          logo_url: string | null
          name: string
          permissions: Json | null
          position: string | null
          role: Database["public"]["Enums"]["user_role"]
          service_type_access:
            | Database["public"]["Enums"]["service_type"][]
            | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by_admin_id?: string | null
          email: string
          employee_creation_limit?: number | null
          gmail_connected?: boolean | null
          google_id?: string | null
          id: string
          logo_url?: string | null
          name: string
          permissions?: Json | null
          position?: string | null
          role: Database["public"]["Enums"]["user_role"]
          service_type_access?:
            | Database["public"]["Enums"]["service_type"][]
            | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by_admin_id?: string | null
          email?: string
          employee_creation_limit?: number | null
          gmail_connected?: boolean | null
          google_id?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          permissions?: Json | null
          position?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          service_type_access?:
            | Database["public"]["Enums"]["service_type"][]
            | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_created_by_admin_id_fkey"
            columns: ["created_by_admin_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      convert_lead_to_customer: {
        Args: {
          lead_id: string
          customer_data: Json
          service_types: Database["public"]["Enums"]["service_type"][]
        }
        Returns: string
      }
      delete_admin_cascade: {
        Args: { admin_id: string }
        Returns: Json
      }
      delete_user_safely: {
        Args: { user_id_to_delete: string }
        Returns: boolean
      }
      get_admin_deletion_impact: {
        Args: { admin_id: string }
        Returns: Json
      }
      get_current_user_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          email: string
          role: Database["public"]["Enums"]["user_role"]
          user_position: string
          permissions: Json
          service_type_access: Database["public"]["Enums"]["service_type"][]
          logo_url: string
          gmail_connected: boolean
          created_by_admin_id: string
          employee_creation_limit: number
          created_at: string
        }[]
      }
      get_dashboard_stats: {
        Args: { user_id: string }
        Returns: {
          total_leads: number
          total_customers: number
          pending_follow_ups: number
          this_month_conversions: number
        }[]
      }
      get_service_type_distribution: {
        Args: { user_id: string }
        Returns: {
          service_type: string
          count: number
        }[]
      }
      get_subordinate_ids: {
        Args: { admin_id: string }
        Returns: string[]
      }
      get_user_role: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_user_role_cached: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      is_admin_of_user: {
        Args: { admin_id: string; user_id: string }
        Returns: boolean
      }
      transfer_admin_data: {
        Args: { from_admin_id: string; to_admin_id: string }
        Returns: Json
      }
    }
    Enums: {
      service_type:
        | "training"
        | "wealth"
        | "equity"
        | "insurance"
        | "mutual_funds"
        | "PMS"
        | "AIF"
        | "others"
      user_role:
        | "developer"
        | "admin"
        | "employee"
        | "relationship_manager"
        | "operations_executive"
        | "accountant"
        | "senior_sales_manager"
        | "junior_sales_manager"
        | "manager"
        | "executive"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      service_type: [
        "training",
        "wealth",
        "equity",
        "insurance",
        "mutual_funds",
        "PMS",
        "AIF",
        "others",
      ],
      user_role: [
        "developer",
        "admin",
        "employee",
        "relationship_manager",
        "operations_executive",
        "accountant",
        "senior_sales_manager",
        "junior_sales_manager",
        "manager",
        "executive",
      ],
    },
  },
} as const
