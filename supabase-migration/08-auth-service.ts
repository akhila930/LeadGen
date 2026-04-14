// Updated Authentication Service for Supabase
// Replace your existing auth service with this

import { supabase, supabaseAdmin } from './supabase-config'
import type { User, Session } from '@supabase/supabase-js'
import type { Database } from './supabase-config'

type UserProfile = Database['public']['Tables']['users']['Row']
type UserRole = Database['public']['Enums']['user_role']

export interface AuthUser extends UserProfile {
  session?: Session
}

class AuthService {
  // Sign up with email and password
  async signUp(email: string, password: string, userData: {
    name: string
    role?: UserRole
    position?: string
  }) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: userData.name,
            role: userData.role || 'employee',
            position: userData.position
          }
        }
      })

      if (error) throw error

      return { user: data.user, session: data.session }
    } catch (error) {
      console.error('Sign up error:', error)
      throw error
    }
  }

  // Sign in with email and password
  async signIn(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error

      // Get user profile
      const profile = await this.getUserProfile(data.user.id)
      
      return {
        user: data.user,
        session: data.session,
        profile
      }
    } catch (error) {
      console.error('Sign in error:', error)
      throw error
    }
  }

  // Sign in with Google OAuth
  async signInWithGoogle() {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
            scope: 'openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send'
          }
        }
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Google sign in error:', error)
      throw error
    }
  }

  // Sign out
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (error) {
      console.error('Sign out error:', error)
      throw error
    }
  }

  // Get current session
  async getSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      if (error) throw error
      return session
    } catch (error) {
      console.error('Get session error:', error)
      return null
    }
  }

  // Get current user
  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      if (error) throw error
      if (!user) return null

      const profile = await this.getUserProfile(user.id)
      const session = await this.getSession()

      return {
        ...profile,
        session
      }
    } catch (error) {
      console.error('Get current user error:', error)
      return null
    }
  }

  // Get user profile from database
  async getUserProfile(userId: string): Promise<UserProfile> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Get user profile error:', error)
      throw error
    }
  }

  // Update user profile
  async updateUserProfile(userId: string, updates: Partial<UserProfile>) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Update user profile error:', error)
      throw error
    }
  }

  // Create user (admin function)
  async createUser(userData: {
    email: string
    password: string
    name: string
    role: UserRole
    position?: string
    createdByAdminId?: string
    permissions?: any
    serviceTypeAccess?: string[]
  }) {
    try {
      if (!supabaseAdmin) {
        throw new Error('Admin client not available')
      }

      // Create auth user
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true,
        user_metadata: {
          name: userData.name,
          role: userData.role,
          position: userData.position
        }
      })

      if (authError) throw authError

      // Create user profile
      const { data: profileData, error: profileError } = await supabaseAdmin
        .from('users')
        .insert({
          id: authData.user.id,
          name: userData.name,
          email: userData.email,
          role: userData.role,
          position: userData.position,
          created_by_admin_id: userData.createdByAdminId,
          permissions: userData.permissions || this.getDefaultPermissions(userData.role),
          service_type_access: userData.serviceTypeAccess || ['training']
        })
        .select()
        .single()

      if (profileError) throw profileError

      return {
        user: authData.user,
        profile: profileData
      }
    } catch (error) {
      console.error('Create user error:', error)
      throw error
    }
  }

  // Get default permissions based on role
  private getDefaultPermissions(role: UserRole) {
    const basePermissions = {
      leads: {
        view: 'assigned',
        create: true,
        edit: 'assigned',
        delete: 'created',
        assign: false,
        convert: true,
        import: false
      },
      customers: {
        view: 'assigned',
        create: true,
        edit: 'assigned',
        delete: 'created',
        assign: false,
        import: false
      },
      communications: {
        view: 'assigned',
        create: true,
        edit: 'created',
        delete: 'created'
      },
      followUps: {
        view: 'assigned',
        create: true,
        edit: 'created',
        delete: 'created'
      },
      users: {
        view: 'none',
        create: false,
        edit: 'none',
        delete: false
      },
      renewals: {
        view: 'assigned',
        manage: 'assigned'
      },
      serviceTypes: ['training']
    }

    if (role === 'developer') {
      return {
        ...basePermissions,
        leads: { ...basePermissions.leads, view: 'all', edit: 'all', delete: 'all', assign: true, import: true },
        customers: { ...basePermissions.customers, view: 'all', edit: 'all', delete: 'all', assign: true, import: true },
        communications: { ...basePermissions.communications, view: 'all', edit: 'all', delete: 'all' },
        followUps: { ...basePermissions.followUps, view: 'all', edit: 'all', delete: 'all' },
        users: { view: 'all', create: true, edit: 'all', delete: true },
        renewals: { view: 'all', manage: 'all' },
        serviceTypes: ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others']
      }
    }

    if (role === 'admin') {
      return {
        ...basePermissions,
        leads: { ...basePermissions.leads, view: 'subordinates', edit: 'subordinates', delete: 'subordinates', assign: true, import: true },
        customers: { ...basePermissions.customers, view: 'subordinates', edit: 'subordinates', delete: 'subordinates', assign: true, import: true },
        communications: { ...basePermissions.communications, view: 'subordinates', edit: 'subordinates', delete: 'subordinates' },
        followUps: { ...basePermissions.followUps, view: 'subordinates', edit: 'subordinates', delete: 'subordinates' },
        users: { view: 'subordinates', create: true, edit: 'subordinates', delete: false },
        renewals: { view: 'subordinates', manage: 'subordinates' },
        serviceTypes: ['training', 'wealth', 'equity', 'insurance']
      }
    }

    return basePermissions
  }

  // Listen to auth state changes
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(callback)
  }

  // Check if user has permission
  hasPermission(user: UserProfile, resource: string, action: string, scope?: string): boolean {
    const permissions = user.permissions
    if (!permissions || !permissions[resource]) return false

    const resourcePermissions = permissions[resource]
    const permission = resourcePermissions[action]

    if (typeof permission === 'boolean') {
      return permission
    }

    if (typeof permission === 'string' && scope) {
      return permission === scope || permission === 'all'
    }

    return false
  }

  // Check if user can access service type
  canAccessServiceType(user: UserProfile, serviceType: string): boolean {
    return user.service_type_access?.includes(serviceType as any) || false
  }
}

export const authService = new AuthService()
export default authService
