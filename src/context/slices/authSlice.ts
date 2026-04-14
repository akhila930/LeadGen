import { useState, useEffect, useCallback } from 'react';
import { User, Role, LoginCredentials, AuthResponse, ServiceType } from '@/types';
import { authService } from '@/services/authService';
import { api } from '@/services/api';
import { supabase } from '@/lib/supabase/config';

// Define the expected structure of the decoded JWT payload
// interface JwtPayload { ... } // No longer needed here if verifyToken handles it

export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
}

export interface AuthActions {
  // Update login signature - Role is determined by backend now
  login: (credentials: Omit<LoginCredentials, 'role'>) => Promise<boolean>;
  logout: () => void;
  hasServiceTypeAccess: (serviceType: ServiceType) => boolean;
  loginWithGoogle: (idToken: string) => Promise<boolean>;
  updateCurrentUser: (updatedUser: User) => void;
}

export const useAuthSlice = (/* users parameter might not be needed anymore */): AuthState & AuthActions => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  const storeToken = (token: string) => localStorage.setItem('authToken', token);
  const getToken = () => localStorage.getItem('authToken');
  const removeToken = () => localStorage.removeItem('authToken');

  const verifyAndSetUser = useCallback(async (token: string) => {
    setIsLoadingAuth(true);
    try {
      console.log("Verifying token...");
      const user = await authService.verifyToken(token);
      console.log("Token verified, user:", user);
      setCurrentUser(user);
      setIsAuthenticated(true);
    } catch (error) {
      console.error("Token verification failed on load:", error);
      removeToken();
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let authSubscription: any = null;

    // Avoid destructive resets; only clear if no session exists
    const forceResetAuth = async () => {
      if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            console.log('[Auth Slice] No session found; clearing stale local auth caches...');
            localStorage.removeItem('crm-supabase-auth-token');
            localStorage.removeItem('sb-gqcckluwaqyxxeysldgg-auth-token');
            localStorage.removeItem('authToken');
            sessionStorage.clear();
            await supabase.auth.signOut({ scope: 'local' });
          }
        } catch {}
      }
    };

    // Helper function to load user profile
    const loadUserProfile = async (session: any) => {
      if (!mounted) return;

      try {
        console.log('[Auth Slice] Loading user profile for:', session.user.id);

        const { data: profile, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (error) {
          console.error('[Auth Slice] Profile fetch error:', error);
          throw error;
        }

        if (!mounted) return;

        if (profile) {
          // Set default permissions for developers if not set
          let permissions = profile.permissions;
          if (profile.role === 'developer' && !permissions) {
            permissions = {
              // User management permissions
              viewUsers: 'all',
              createAdmin: true,
              createEmployee: true,
              editUserPermissions: true,
              deleteUser: true,
              clearSystemData: true,

              // Leads permissions
              viewLeads: 'all',
              createLeads: true,
              editLeads: 'all',
              deleteLeads: 'all',
              assignLeads: true,

              // Customers permissions
              viewCustomers: 'all',
              createCustomers: true,
              editCustomers: 'all',
              deleteCustomers: 'all',
              assignCustomers: true,
              manageRenewals: true,

              // Communications permissions
              viewCommunications: 'all',
              addCommunications: true,
              playRecordings: true,
              downloadRecordings: true
            };
          }

          const user: User = {
            id: profile.id,
            name: profile.name,
            email: profile.email,
            role: profile.role as Role,
            position: profile.position || '',
            createdAt: profile.created_at,
            permissions: permissions,
            serviceTypeAccess: profile.service_type_access as ServiceType[] || ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'],
            logoUrl: profile.logo_url,
            gmailConnected: profile.gmail_connected,
            createdByAdminId: profile.created_by_admin_id,
            employeeCreationLimit: profile.employee_creation_limit
          };

          console.log('[Auth Slice] Setting user in state:', user);
          setCurrentUser(user);
          setIsAuthenticated(true);
          storeToken(session.access_token);
        }
      } catch (error) {
        console.error('[Auth Slice] Failed to get user profile:', error);
        // Clear auth state on profile fetch failure
        setCurrentUser(null);
        setIsAuthenticated(false);
        removeToken();
      } finally {
        if (mounted) {
          setIsLoadingAuth(false);
        }
      }
    };

    // Initialize auth state
    const initializeAuth = async () => {
      try {
        console.log('[Auth Slice] Initializing auth...');

        // Force reset on localhost
        await forceResetAuth();

        // Get current session
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('[Auth Slice] Session fetch error:', error);
          throw error;
        }

        if (!mounted) return;

        if (session?.user) {
          console.log('[Auth Slice] Found existing session, loading profile...');
          await loadUserProfile(session);
        } else {
          console.log('[Auth Slice] No existing session found');
          setIsLoadingAuth(false);
        }

        // Set up auth state listener AFTER initial check
        authSubscription = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log(`[Auth Slice] Auth event: ${event}`, {
              hasSession: !!session,
              userId: session?.user?.id
            });

            if (!mounted) return;

            switch (event) {
              case 'SIGNED_OUT':
                console.log('[Auth Slice] User signed out');
                setCurrentUser(null);
                setIsAuthenticated(false);
                removeToken();
                setIsLoadingAuth(false);
                break;

              case 'SIGNED_IN':
                console.log('[Auth Slice] User signed in');
                if (session) {
                  await loadUserProfile(session);
                }
                break;

              case 'TOKEN_REFRESHED':
                console.log('[Auth Slice] Token refreshed');
                if (session) {
                  storeToken(session.access_token);
                }
                break;

              default:
                // Handle other events if needed
                break;
            }
          }
        );

      } catch (error) {
        console.error('[Auth Slice] Auth initialization failed:', error);
        if (mounted) {
          setCurrentUser(null);
          setIsAuthenticated(false);
          setIsLoadingAuth(false);
        }
      }
    };

    // Start initialization
    initializeAuth();

    return () => {
      mounted = false;
      if (authSubscription?.data?.subscription) {
        authSubscription.data.subscription.unsubscribe();
      }
    };
  }, []);

  // Update login function signature
  const login = async (credentials: Omit<LoginCredentials, 'role'>): Promise<boolean> => {
    setIsLoadingAuth(true);
    try {
      console.log('[Auth Slice] Starting login process...');

      // Force clear all auth data first
      if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
        localStorage.removeItem('crm-supabase-auth-token');
        localStorage.removeItem('sb-gqcckluwaqyxxeysldgg-auth-token');
        localStorage.removeItem('authToken');
        sessionStorage.clear();
      }

      // Sign out any existing session
      await supabase.auth.signOut({ scope: 'local' });

      // Small delay to ensure cleanup is complete
      await new Promise(resolve => setTimeout(resolve, 100));

      console.log('[Auth Slice] Attempting Supabase login...');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password
      });

      if (error) {
        console.error('[Auth Slice] Supabase login error:', error);
        throw error;
      }

      if (!data.session || !data.user) {
        throw new Error('No session or user returned from login');
      }

      console.log('[Auth Slice] Supabase login successful, fetching profile...');

      // Fetch user profile
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        console.error('[Auth Slice] Profile fetch error:', profileError);
        throw profileError;
      }

      if (!profile) {
        throw new Error('User profile not found');
      }

      // Set default permissions for developers if not set
      let permissions = profile.permissions;
      if (profile.role === 'developer' && !permissions) {
        permissions = {
          // User management permissions
          viewUsers: 'all',
          createAdmin: true,
          createEmployee: true,
          editUserPermissions: true,
          deleteUser: true,
          clearSystemData: true,

          // Leads permissions
          viewLeads: 'all',
          createLeads: true,
          editLeads: 'all',
          deleteLeads: 'all',
          assignLeads: true,

          // Customers permissions
          viewCustomers: 'all',
          createCustomers: true,
          editCustomers: 'all',
          deleteCustomers: 'all',
          assignCustomers: true,
          manageRenewals: true,

          // Communications permissions
          viewCommunications: 'all',
          addCommunications: true,
          playRecordings: true,
          downloadRecordings: true
        };
      }

      const user: User = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role as Role,
        position: profile.position || '',
        createdAt: profile.created_at,
        permissions: permissions,
        serviceTypeAccess: profile.service_type_access as ServiceType[] || ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'],
        logoUrl: profile.logo_url,
        gmailConnected: profile.gmail_connected,
        createdByAdminId: profile.created_by_admin_id,
        employeeCreationLimit: profile.employee_creation_limit
      };

      console.log('[Auth Slice] Login successful, setting user state:', user);
      storeToken(data.session.access_token);
      setCurrentUser(user);
      setIsAuthenticated(true);

      return true;

    } catch (error) {
      console.error('[Auth Slice] Login failed:', error);
      removeToken();
      setIsAuthenticated(false);
      setCurrentUser(null);
      return false;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const logout = async () => {
    console.log("[Auth Slice] Logging out user...");
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
      // Also call the auth service logout for any additional cleanup
      await authService.logout();
    } catch (error) {
      console.error('[Auth Slice] Logout error:', error);
    }

    // Clear all local state
    removeToken();
    localStorage.removeItem('crm-supabase-auth-token');
    setCurrentUser(null);
    setIsAuthenticated(false);
    setIsLoadingAuth(false);

    console.log("[Auth Slice] Logout complete");
  };

  // Hierarchical service type access logic
  const hasServiceTypeAccess = (serviceType: ServiceType): boolean => {
     console.log(`[hasServiceTypeAccess] Checking access to ${serviceType} for user:`, currentUser?.id, currentUser?.role);
    console.log(`[hasServiceTypeAccess] Current user serviceTypeAccess:`, currentUser?.serviceTypeAccess);
    
    if (!currentUser) {
      console.log(`[hasServiceTypeAccess] No current user`);
      return false;
    }

    // Developers have access to all service types
    if (currentUser.role === 'developer') {
      console.log(`[hasServiceTypeAccess] Developer has access to all service types`);
      return true;
    }

    // For admins and employees, check their assigned service type access
    // This implements the hierarchical system where:
    // - Developers assign service types to admins
    // - Admins assign subset of their service types to employees
    if (currentUser.serviceTypeAccess && currentUser.serviceTypeAccess.length > 0) {
      const hasAccess = currentUser.serviceTypeAccess.includes(serviceType);
      console.log(`[hasServiceTypeAccess] User has access to ${serviceType}:`, hasAccess);
      return hasAccess;
    }

    // Fallback to permissions.allowedServiceTypes if serviceTypeAccess is not set
    if (currentUser.permissions?.allowedServiceTypes) {
      const hasAccess = currentUser.permissions.allowedServiceTypes.includes(serviceType);
      console.log(`[hasServiceTypeAccess] Fallback check for ${serviceType}:`, hasAccess);
      return hasAccess;
    }

    // Default fallback - no access
    console.warn(`[hasServiceTypeAccess] User ${currentUser.id} has no service type access configured`);
    return false;
  };

  const loginWithGoogle = async (idToken: string): Promise<boolean> => {
    setIsLoadingAuth(true);
    try {
      const response: AuthResponse = await authService.loginWithGoogle(idToken);
      if (response.token && response.user) {
        storeToken(response.token);
        setCurrentUser(response.user);
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Google login failed:', error);
      removeToken();
      setIsAuthenticated(false);
      setCurrentUser(null);
      return false;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const updateCurrentUser = (updatedUser: User) => {
    console.log("AuthSlice: Updating current user:", updatedUser);
    setCurrentUser(updatedUser);
  };

  return {
    currentUser,
    isAuthenticated,
    isLoadingAuth,
    login,
    logout,
    hasServiceTypeAccess,
    loginWithGoogle,
    updateCurrentUser,
  };
};
