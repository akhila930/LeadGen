// Updated AuthContext for Supabase
// Replace your existing AuthContext with this

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { Session, User } from '@supabase/supabase-js'
import { authService, type AuthUser } from '../lib/supabase/auth'
import { supabase } from '../lib/supabase/config'

interface AuthContextType {
  user: AuthUser | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<any>
  signUp: (email: string, password: string, userData: any) => Promise<any>
  signInWithGoogle: () => Promise<any>
  signOut: () => Promise<void>
  updateProfile: (updates: any) => Promise<any>
  hasPermission: (resource: string, action: string, scope?: string) => boolean
  canAccessServiceType: (serviceType: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        setSession(session)
        
        if (session?.user) {
          const profile = await authService.getUserProfile(session.user.id)
          setUser({ ...profile, session })
        }
      } catch (error) {
        console.error('Error getting initial session:', error)
      } finally {
        setLoading(false)
      }
    }

    getInitialSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session)
        setSession(session)
        
        if (session?.user) {
          try {
            const profile = await authService.getUserProfile(session.user.id)
            setUser({ ...profile, session })
          } catch (error) {
            console.error('Error getting user profile:', error)
            setUser(null)
          }
        } else {
          setUser(null)
        }
        
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true)
      const result = await authService.signIn(email, password)
      return result
    } catch (error) {
      console.error('Sign in error:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signUp = async (email: string, password: string, userData: any) => {
    try {
      setLoading(true)
      const result = await authService.signUp(email, password, userData)
      return result
    } catch (error) {
      console.error('Sign up error:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signInWithGoogle = async () => {
    try {
      setLoading(true)
      const result = await authService.signInWithGoogle()
      return result
    } catch (error) {
      console.error('Google sign in error:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setLoading(true)
      await authService.signOut()
      setUser(null)
      setSession(null)
    } catch (error) {
      console.error('Sign out error:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const updateProfile = async (updates: any) => {
    try {
      if (!user) throw new Error('No user logged in')
      
      const updatedProfile = await authService.updateUserProfile(user.id, updates)
      setUser({ ...updatedProfile, session })
      return updatedProfile
    } catch (error) {
      console.error('Update profile error:', error)
      throw error
    }
  }

  const hasPermission = (resource: string, action: string, scope?: string): boolean => {
    if (!user) return false
    return authService.hasPermission(user, resource, action, scope)
  }

  const canAccessServiceType = (serviceType: string): boolean => {
    if (!user) return false
    return authService.canAccessServiceType(user, serviceType)
  }

  const value: AuthContextType = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    updateProfile,
    hasPermission,
    canAccessServiceType
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Higher-order component for protected routes
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>,
  requiredRole?: string
) => {
  return (props: P) => {
    const { user, loading } = useAuth()

    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      )
    }

    if (!user) {
      // Redirect to login or show login component
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
            <p>Please log in to access this page.</p>
          </div>
        </div>
      )
    }

    if (requiredRole && user.role !== requiredRole) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
            <p>You don't have permission to access this page.</p>
          </div>
        </div>
      )
    }

    return <Component {...props} />
  }
}

// Hook for checking permissions
export const usePermissions = () => {
  const { user, hasPermission, canAccessServiceType } = useAuth()

  return {
    user,
    hasPermission,
    canAccessServiceType,
    isDeveloper: user?.role === 'developer',
    isAdmin: user?.role === 'admin',
    isEmployee: user?.role === 'employee',
    canViewAll: user?.role === 'developer',
    canViewSubordinates: user?.role === 'admin' || user?.role === 'developer',
    canCreateUsers: hasPermission('users', 'create'),
    canManageLeads: hasPermission('leads', 'create'),
    canManageCustomers: hasPermission('customers', 'create'),
    canImportData: hasPermission('leads', 'import') || hasPermission('customers', 'import')
  }
}

export default AuthContext
