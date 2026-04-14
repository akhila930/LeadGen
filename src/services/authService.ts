import { supabase } from '@/lib/supabase/config';
import { authService as supabaseAuthService } from '@/lib/supabase/auth';
import { LoginCredentials, AuthResponse, User, ServiceType, Role, UserPermissions } from '@/types'; // Import new types

// Update JwtPayload interface to only contain essential fields from the token for initial validation
interface JwtPayload {
  id: string; // Essential for fetching full profile
  iat?: number;
  exp?: number; // Essential for expiration check
}

/**
 * Attempts to log in a user using Supabase authentication.
 * @param credentials User's email and password.
 * @returns Promise resolving to the authentication response (e.g., user data and token).
 */
const login = async (credentials: Omit<LoginCredentials, 'role'>): Promise<AuthResponse> => {
  try {
    console.log('Attempting Supabase login...');
    const result = await supabaseAuthService.signIn(credentials.email, credentials.password);

    if (result.user && result.session && result.profile) {
      console.log('Supabase login successful:', result.profile);

      // Convert Supabase user to our User type
      const user: User = {
        id: result.profile.id,
        name: result.profile.name,
        email: result.profile.email,
        role: result.profile.role as Role,
        position: result.profile.position || '',
        createdAt: result.profile.created_at,
        permissions: result.profile.permissions as UserPermissions,
        serviceTypeAccess: result.profile.service_type_access as ServiceType[],
        logoUrl: result.profile.logo_url,
        gmailConnected: result.profile.gmail_connected,
        createdByAdminId: result.profile.created_by_admin_id,
        employeeCreationLimit: result.profile.employee_creation_limit
      };

      return {
        user,
        token: result.session.access_token
      };
    } else {
      throw new Error('Login failed - invalid response');
    }
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
};

/**
 * Verifies a token by getting the current user from Supabase.
 * @param token The JWT token string (not used with Supabase as it manages sessions).
 * @returns Promise resolving to the User object if token is valid and profile is fetched.
 * @throws Error if token is invalid, expired, or profile fetch fails.
 */
const verifyToken = async (token: string): Promise<User> => {
  try {
    console.log('[authService] Verifying token with Supabase...');
    const currentUser = await supabaseAuthService.getCurrentUser();

    if (!currentUser) {
      throw new Error('No authenticated user found');
    }

    // Convert Supabase user to our User type
    const user: User = {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role as Role,
      position: currentUser.position || '',
      createdAt: currentUser.created_at,
      permissions: currentUser.permissions as UserPermissions,
      serviceTypeAccess: currentUser.service_type_access as ServiceType[],
      logoUrl: currentUser.logo_url,
      gmailConnected: currentUser.gmail_connected,
      createdByAdminId: currentUser.created_by_admin_id,
      employeeCreationLimit: currentUser.employee_creation_limit
    };

    console.log('[authService] User profile verified successfully:', user);
    return user;

  } catch (error) {
    console.error('Token verification failed:', error);
    throw error instanceof Error ? error : new Error('Token verification failed');
  }
};

/**
 * Logout functionality using Supabase.
 */
const logout = async () => {
  try {
    await supabaseAuthService.signOut();
    localStorage.removeItem('authToken'); // Keep for compatibility
    console.log('User logged out successfully');
  } catch (error) {
    console.error('Logout failed:', error);
    // Still remove local token even if Supabase logout fails
    localStorage.removeItem('authToken');
  }
};

/**
 * Google login functionality using Supabase.
 */
const loginWithGoogle = async (idToken: string): Promise<AuthResponse> => {
  try {
    console.log('Attempting Google login with Supabase...');
    await supabaseAuthService.signInWithGoogle();

    // After Google OAuth, get the current user
    const currentUser = await supabaseAuthService.getCurrentUser();

    if (!currentUser || !currentUser.session) {
      throw new Error('Google login failed - no user session');
    }

    // Convert Supabase user to our User type
    const user: User = {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role as Role,
      position: currentUser.position || '',
      createdAt: currentUser.created_at,
      permissions: currentUser.permissions as UserPermissions,
      serviceTypeAccess: currentUser.service_type_access as ServiceType[],
      logoUrl: currentUser.logo_url,
      gmailConnected: currentUser.gmail_connected,
      createdByAdminId: currentUser.created_by_admin_id,
      employeeCreationLimit: currentUser.employee_creation_limit
    };

    return {
      user,
      token: currentUser.session.access_token
    };
  } catch (error) {
    console.error('Google login failed:', error);
    throw error;
  }
};

export const authService = {
  login,
  logout,
  verifyToken,
  loginWithGoogle,
};