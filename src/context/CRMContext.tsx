import React, { ReactNode, useCallback } from 'react';
// Remove the conflicting import and use our own interface
// import { CRMContextType } from './CRMContextTypes';
import { leads as initialLeads, customers as initialCustomers } from '@/data/dummyData';
import { useEffect, useState } from 'react';
import { userService } from '@/services/userService';
import { User, UserPermissions, ServiceType, Lead, Customer, FollowUp } from '@/types';
import { CRMContext } from './hooks';
import { addRemark as addRemarkService } from '@/services/remarkService';

// Define UserCreationPayload locally or import from userService if shared
type UserCreationPayload = Omit<User, 'id' | 'createdAt'> & { password?: string };

// Import slices
import { useAuthSlice, AuthActions, AuthState } from './slices/authSlice';
import { useLeadSlice, LeadState, LeadActions } from './slices/leadSlice';
import { useCustomerSlice, CustomerState, CustomerActions } from './slices/customerSlice';
import { useFollowUpSlice, FollowUpState, FollowUpActions } from './slices/followUpSlice';
import { ConversionActions, ConversionState, useConversionSlice } from './slices/conversionSlice';
import { useCommunicationSlice, CommunicationState, CommunicationActions } from './slices/communicationSlice';
import { NewFollowUpData } from './slices/followUpSlice';

// Define our own CRMContextType that matches all the used types in this file
export interface CRMContextType {
  // Auth-related
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  currentUser: User | null;
  login: AuthActions['login'];
  logout: AuthActions['logout'];
  loginWithGoogle: (idToken: string) => Promise<boolean>;
  hasServiceTypeAccess: (serviceType: ServiceType) => boolean;
  
  // Lead-related
  leads: Lead[];
  isLoadingLeads: boolean;
  errorLoadingLeads: string | null;
  addLead: LeadActions['addLead'];
  updateLead: LeadActions['updateLead'];
  deleteLead: LeadActions['deleteLead'];
  assignLead: LeadActions['assignLead'];
  clearAllLeads: LeadActions['clearAllLeads'];
  fetchLeads: LeadActions['fetchLeads'];
  getLeadsByAssignee: LeadActions['getLeadsByAssignee'];
  
  // Customer-related
  customers: Customer[];
  isLoadingCustomers: boolean;
  errorLoadingCustomers: string | null;
  addCustomer: CustomerActions['addCustomer'];
  updateCustomer: CustomerActions['updateCustomer'];
  deleteCustomer: CustomerActions['deleteCustomer'];
  clearAllCustomers: CustomerActions['clearAllCustomers'];
  addRenewalHistory: CustomerActions['addRenewalHistory'];
  getCustomersByAssignee: CustomerActions['getCustomersByAssignee'];
  fetchCustomers: CustomerActions['fetchCustomers'];
  
  // Follow-up related
  addFollowUp: (entityType: 'lead' | 'customer', entityId: string | number, followUp: NewFollowUpData) => Promise<void>;
  getPendingFollowUps: FollowUpActions['getPendingFollowUps'];
  markFollowUpAsDone: FollowUpActions['markFollowUpAsDone'];
  
  // Conversion related
  convertLeadToCustomer: ConversionActions['convertLeadToCustomer'];
  
  // Communication related
  addCommunication: CommunicationActions['addCommunication'];
  getCommunicationHistoryForEntity: CommunicationActions['getCommunicationHistoryForEntity'];
  getAllCommunicationHistory: CommunicationActions['getAllCommunicationHistory'];
  isLoadingCommunicationHistory: boolean;
  errorLoadingCommunicationHistory: string | null;
  
  // User management
  users: User[];
  isLoadingUsers: boolean;
  errorLoadingUsers: string | null;
  fetchUsers: () => Promise<void>;
  addUser: (userData: UserCreationPayload) => Promise<User>;
  addAdmin: (adminData: FormData) => Promise<User>;
  deleteUser: (userId: string) => Promise<void>;
  deleteUserEnhanced: (userId: string, action: 'delete_all' | 'transfer', transferToAdminId?: string) => Promise<void>;
  getAdminDeletionImpact: (adminId: string) => Promise<any>;
  updateUserPermissions: (userId: string, permissions: UserPermissions, serviceTypes?: string[]) => Promise<User>;

  // Profile management
  updateCurrentUser: (updatedUser: User) => void;
  
  // Remarks
  addRemark: (entityType: 'lead' | 'customer', entityId: string | number, remarkText: string, remarkType: string) => Promise<unknown>;
  
  // Developer Admin Filter
  developerAdminFilterId: string | null;
  setDeveloperAdminFilter: (adminId: string | null) => void;

  // Developer Employee Filter (extends admin filter)
  developerEmployeeFilterId: string | null;
  setDeveloperEmployeeFilter: (employeeId: string | null) => void;

  // Admin Employee Filter (for admin users to filter by their employees)
  adminEmployeeFilterId: string | null;
  setAdminEmployeeFilter: (employeeId: string | null) => void;

  remarksRefreshTrigger: number;
}

export const CRMProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [errorUsers, setErrorUsers] = useState<string | null>(null);
  // --- State for Developer Admin Filter ---
  const [developerAdminFilterId, setDeveloperAdminFilterId] = useState<string | null>(null);
  const [developerEmployeeFilterId, setDeveloperEmployeeFilterId] = useState<string | null>(null);

  // --- State for Admin Employee Filter ---
  const [adminEmployeeFilterId, setAdminEmployeeFilterId] = useState<string | null>(null);

  const [remarksRefreshTrigger, setRemarksRefreshTrigger] = useState(0);

  // Initialize slices
  const authSlice = useAuthSlice();
  const leadSlice = useLeadSlice();
  const customerSlice = useCustomerSlice();

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    setErrorUsers(null);
    try {
      console.log("Attempting to fetch users via API...");
      console.log("Current user permissions:", authSlice.currentUser?.permissions);
      const fetchedUsers = await userService.getAllUsers();
      console.log("Raw fetched users data:", fetchedUsers);
      
      if (!fetchedUsers) {
        console.error("No users data received");
        setErrorUsers('No users data received from server');
        setUsers([]);
        return;
      }

      if (!Array.isArray(fetchedUsers)) {
        console.error("Invalid users data received:", fetchedUsers);
        setErrorUsers('Invalid users data received from server');
        setUsers([]);
        return;
      }

      console.log("Setting users in state:", fetchedUsers);
      setUsers(fetchedUsers);
    } catch (err) {
      console.error("Error fetching users:", err);
      setErrorUsers(err instanceof Error ? err.message : 'Failed to fetch users');
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  }, [authSlice.currentUser]);

  // --- User Management Actions ---
  const addUser = useCallback(async (userData: UserCreationPayload) => {
    try {
      let newUser;

      // Use appropriate creation method based on role
      if (userData.role === 'admin') {
        // For admin creation, convert to the format expected by addAdmin
        const adminFormData = new FormData();
        adminFormData.append('name', userData.name);
        adminFormData.append('email', userData.email);
        adminFormData.append('password', userData.password || '');
        if (userData.employeeCreationLimit) {
          adminFormData.append('employeeCreationLimit', userData.employeeCreationLimit.toString());
        }
        newUser = await userService.addAdmin(adminFormData);
      } else if (userData.role === 'employee') {
        // Use the new addEmployee function for employees
        newUser = await userService.addEmployee(userData);
      } else {
        // For developer and other roles, use the general createUser function
        newUser = await userService.createUser(userData);
      }

      setUsers(prev => [...prev, newUser]);
      return newUser;
    } catch (error) {
      console.error("Error adding user in context:", error);
      throw error;
    }
  }, []);

  const deleteUser = useCallback(async (userId: string) => {
    try {
      await userService.deleteUser(userId);
      setUsers(prev => prev.filter(user => user.id !== userId));
    } catch (error) {
       console.error(`Error deleting user ${userId} in context:`, error);
       throw error;
    }
  }, []);

  const deleteUserEnhanced = useCallback(async (userId: string, action: 'delete_all' | 'transfer', transferToAdminId?: string) => {
    try {
      await userService.deleteUserEnhanced(userId, action, transferToAdminId);

      // If transferring, we need to refresh all users to see the updates
      // If deleting all, we need to remove the deleted users from state
      if (action === 'transfer') {
        await fetchUsers(); // Full refresh to see transferred data
      } else {
        // For delete_all, remove the admin and potentially their employees
        const userToDelete = users.find(u => u.id === userId);
        if (userToDelete?.role === 'admin') {
          // Remove admin and their employees
          setUsers(prev => prev.filter(user =>
            user.id !== userId && user.createdByAdminId !== userId
          ));
        } else {
          // Remove just the user
          setUsers(prev => prev.filter(user => user.id !== userId));
        }
      }
    } catch (error) {
       console.error(`Error deleting user ${userId} in context:`, error);
       throw error;
    }
  }, [users, fetchUsers]);

  const getAdminDeletionImpact = useCallback(async (adminId: string) => {
    try {
      return await userService.getAdminDeletionImpact(adminId);
    } catch (error) {
      console.error(`Error getting deletion impact for admin ${adminId}:`, error);
      throw error;
    }
  }, []);

  const updateUserPermissions = useCallback(async (userId: string, permissions: UserPermissions, serviceTypes?: string[]) => {
    try {
      const updatedUser = await userService.updateUserPermissions(userId, permissions, serviceTypes);
      setUsers(prev => prev.map(user => user.id === userId ? { ...user, ...updatedUser } : user));
      return updatedUser;
    } catch (error) {
      console.error(`Error updating permissions for user ${userId} in context:`, error);
      throw error;
    }
  }, []);

  // --- Add Admin Action ---
  const addAdmin = useCallback(async (adminData: FormData) => {
    try {
      const newAdmin = await userService.addAdmin(adminData);
      setUsers(prev => [...prev, newAdmin]);
      return newAdmin;
    } catch (error) {
      console.error("Error adding admin in context:", error);
      throw error;
    }
  }, []);
  // --- End Add Admin Action ---

  // --- Add Remark Action ---
  const addRemark = useCallback(async (entityType: 'lead' | 'customer', entityId: string | number, remarkText: string, remarkType: string) => {
    try {
      console.log("CRMContext: Adding new remark...");
      const newRemark = await addRemarkService({ entityType, entityId, remarkText, remarkType });
      console.log("CRMContext: Remark added successfully, triggering refresh...");
      // Trigger remarks refresh
      setRemarksRefreshTrigger(prev => {
        const newValue = prev + 1;
        console.log("CRMContext: Incrementing remarksRefreshTrigger to:", newValue);
        return newValue;
      });
      return newRemark;
    } catch (error) {
      console.error("Error adding remark in context:", error);
      throw error;
    }
  }, []);
  // --- End Add Remark Action ---

  // --- Update Current User Action ---
  const updateCurrentUser = useCallback((updatedUser: User) => {
    console.log("CRMContext: Updating current user:", updatedUser);
    authSlice.updateCurrentUser(updatedUser);
  }, [authSlice]);
  // --- End Update Current User Action ---

  // --- Set Developer Admin Filter Action ---
  const setDeveloperAdminFilter = useCallback((adminId: string | null) => {
    console.log("[CRMContext] Setting developer admin filter:", adminId);
    setDeveloperAdminFilterId(adminId);
    // Clear employee filter when admin filter changes
    if (developerEmployeeFilterId) {
      setDeveloperEmployeeFilterId(null);
    }
  }, [developerEmployeeFilterId]);

  // --- Set Developer Employee Filter Action ---
  const setDeveloperEmployeeFilter = useCallback((employeeId: string | null) => {
    console.log("[CRMContext] Setting developer employee filter:", employeeId);
    setDeveloperEmployeeFilterId(employeeId);
  }, []);

  // --- Set Admin Employee Filter Action ---
  const setAdminEmployeeFilter = useCallback((employeeId: string | null) => {
    console.log("[CRMContext] Setting admin employee filter:", employeeId);
    setAdminEmployeeFilterId(employeeId);
  }, []);
  // --- End Set Developer Filter Actions ---

  // --- End User Management Actions ---

  // Initialize communication slice
  const communicationSlice = useCommunicationSlice(
    leadSlice.leads,
    customerSlice.customers,
    users,
    leadSlice.updateLead,
    customerSlice.updateCustomer
  );

  // Destructure fetch functions
  const { fetchLeads: fetchLeadsFromSlice } = leadSlice;
  const { fetchCustomers: fetchCustomersFromSlice } = customerSlice;
  const { fetchCommunicationHistory: fetchCommHistoryFromSlice } = communicationSlice;

  // --- Trigger data fetching based on authentication ---
  useEffect(() => {
    if (authSlice.isAuthenticated) {
      console.log("[CRMContext] Auth successful. Initial data fetch.");
      fetchLeadsFromSlice();
      fetchUsers();
      fetchCustomersFromSlice(developerAdminFilterId); // Initial fetch might pass null
      fetchCommHistoryFromSlice();
    } else {
      console.log("[CRMContext] User not authenticated, clearing data.");
      setUsers([]);
    }
  }, [authSlice.isAuthenticated, fetchLeadsFromSlice, fetchUsers, fetchCustomersFromSlice, fetchCommHistoryFromSlice, developerAdminFilterId]); // Add all dependencies back

  // --- Effect for developerAdminFilterId changes ---
  useEffect(() => {
    if (authSlice.isAuthenticated && authSlice.currentUser?.role === 'developer') {
      console.log(`[CRMContext] developerAdminFilterId changed to: ${developerAdminFilterId}. Refetching customers for developer.`);
      fetchCustomersFromSlice(developerAdminFilterId);
    }
  }, [developerAdminFilterId, authSlice.isAuthenticated, authSlice.currentUser?.role, fetchCustomersFromSlice]);

  // --- Effect for developerEmployeeFilterId changes ---
  useEffect(() => {
    if (authSlice.isAuthenticated && authSlice.currentUser?.role === 'developer' && developerEmployeeFilterId) {
      console.log(`[CRMContext] developerEmployeeFilterId changed to: ${developerEmployeeFilterId}. Refetching customers for developer.`);
      // When employee filter is active, we still need to fetch with the admin filter to get all relevant data
      fetchCustomersFromSlice(developerAdminFilterId);
    }
  }, [developerEmployeeFilterId, authSlice.isAuthenticated, authSlice.currentUser?.role, developerAdminFilterId, fetchCustomersFromSlice]);

  // Create adapter functions to handle type differences between slices
  const adaptedLeadFollowUp = async (leadId: string, followUpData: NewFollowUpData): Promise<void> => {
    if (!leadSlice.addLeadFollowUp) return;
    
    // Convert NewFollowUpData to FollowUp for leadSlice
    const followUp: FollowUp = {
      id: '', // Will be set by the backend
      date: new Date(),
      notes: followUpData.notes,
      nextCallDate: new Date(followUpData.nextCallDate), // Convert string to Date
      leadId: leadId,
      createdBy: '' // Will be set by the backend
    };
    
    await leadSlice.addLeadFollowUp(leadId, followUp);
  };
  
  const adaptedCustomerFollowUp = async (customerId: string, followUpData: NewFollowUpData): Promise<void> => {
    if (!customerSlice.addCustomerFollowUp) return;
    
    // Convert NewFollowUpData to FollowUp for customerSlice
    const followUp: FollowUp = {
      id: '', // Will be set by the backend
      date: new Date(),
      notes: followUpData.notes,
      nextCallDate: new Date(followUpData.nextCallDate), // Convert string to Date
      customerId: customerId,
      createdBy: '' // Will be set by the backend
    };
    
    await customerSlice.addCustomerFollowUp(customerId, followUp);
  };

  const followUpSlice = useFollowUpSlice({
    leads: leadSlice.leads, 
    customers: customerSlice.customers,
    addLeadFollowUp: adaptedLeadFollowUp,
    addCustomerFollowUp: adaptedCustomerFollowUp,
    updateLeadInState: leadSlice.updateLeadLocalState,
    updateCustomerInState: customerSlice.updateCustomer,
  });
  
  const conversionSlice = useConversionSlice(
    leadSlice.leads,
    leadSlice.updateLead,
    leadSlice.removeLeadFromLocalState,
    customerSlice.addCustomer
  );
  
  const contextValue: CRMContextType = {
    leads: leadSlice.leads,
    isLoadingLeads: leadSlice.isLoadingLeads,
    errorLoadingLeads: leadSlice.errorLoadingLeads,
    customers: customerSlice.customers,
    isLoadingCustomers: customerSlice.isLoadingCustomers,
    errorLoadingCustomers: customerSlice.errorLoadingCustomers,
    users,
    isLoadingUsers: loadingUsers,
    errorLoadingUsers: errorUsers,
    currentUser: authSlice.currentUser,
    
    isAuthenticated: authSlice.isAuthenticated,
    isLoadingAuth: authSlice.isLoadingAuth,
    login: authSlice.login,
    logout: authSlice.logout,
    hasServiceTypeAccess: authSlice.hasServiceTypeAccess,
    loginWithGoogle: authSlice.loginWithGoogle,
    
    addLead: leadSlice.addLead,
    updateLead: leadSlice.updateLead,
    deleteLead: leadSlice.deleteLead,
    assignLead: leadSlice.assignLead,
    clearAllLeads: leadSlice.clearAllLeads,
    fetchLeads: leadSlice.fetchLeads,
    
    addCustomer: customerSlice.addCustomer,
    updateCustomer: customerSlice.updateCustomer,
    deleteCustomer: customerSlice.deleteCustomer,
    clearAllCustomers: customerSlice.clearAllCustomers,
    addRenewalHistory: customerSlice.addRenewalHistory,
    getCustomersByAssignee: customerSlice.getCustomersByAssignee,
    fetchCustomers: customerSlice.fetchCustomers,
    
    addFollowUp: followUpSlice.addFollowUp,
    getPendingFollowUps: followUpSlice.getPendingFollowUps,
    markFollowUpAsDone: followUpSlice.markFollowUpAsDone,
    convertLeadToCustomer: conversionSlice.convertLeadToCustomer,
    addCommunication: communicationSlice.addCommunication,
    getCommunicationHistoryForEntity: communicationSlice.getCommunicationHistoryForEntity,
    getAllCommunicationHistory: communicationSlice.getAllCommunicationHistory,
    
    getLeadsByAssignee: leadSlice.getLeadsByAssignee,
    isLoadingCommunicationHistory: communicationSlice.isLoadingHistory,
    errorLoadingCommunicationHistory: communicationSlice.errorLoadingHistory,

    fetchUsers,
    addUser,
    addAdmin,
    deleteUser,
    deleteUserEnhanced,
    getAdminDeletionImpact,
    updateUserPermissions,
    updateCurrentUser,
    addRemark,

    // Developer Admin Filter
    developerAdminFilterId,
    setDeveloperAdminFilter,

    // Developer Employee Filter
    developerEmployeeFilterId,
    setDeveloperEmployeeFilter,

    // Admin Employee Filter
    adminEmployeeFilterId,
    setAdminEmployeeFilter,

    remarksRefreshTrigger,
  };
  
  return <CRMContext.Provider value={contextValue}>{children}</CRMContext.Provider>;
};
