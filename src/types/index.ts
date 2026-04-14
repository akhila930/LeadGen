// CRM Data Types

export type Role = 
  | 'developer' 
  | 'admin' 
  | 'employee' 
  | 'relationship_manager' 
  | 'operations_executive' 
  | 'accountant' 
  | 'senior_sales_manager' 
  | 'junior_sales_manager'
  | 'manager'
  | 'executive';

export type ServiceType = "training" | "equity" | "insurance" | "mutual_funds" | "PMS" | "AIF" | "others";

export type PositionLevel = "junior" | "senior" | "manager" | "executive";

export interface Position {
  id: string;
  name: string;
  description?: string;
  department?: string;
  level?: PositionLevel;
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const ServiceTypeEnum = {
  TRAINING: "training",
  WEALTH: "wealth",
  EQUITY: "equity",
  INSURANCE: "insurance",
  MUTUAL_FUNDS: "mutual_funds",
  PMS: "PMS",
  AIF: "AIF",
  OTHERS: "others"
} as const;

// Service Type Configuration Interface
export interface ServiceTypeConfig {
  id: ServiceType;
  display_name: string;
  description: string;
  is_active: boolean;
  is_paid: boolean;
}

// Service Type Configuration Constants
export const SERVICE_TYPE_CONFIGS: Record<ServiceType, Omit<ServiceTypeConfig, 'id'>> = {
  training: {
    display_name: "Training",
    description: "Training services for wealth management",
    is_active: true,
    is_paid: true // Only training is paid
  },
  wealth: {
    display_name: "Wealth Management",
    description: "Wealth management consulting services",
    is_active: true,
    is_paid: false
  },
  equity: {
    display_name: "Equity",
    description: "Equity investment services",
    is_active: true,
    is_paid: false
  },
  insurance: {
    display_name: "Insurance",
    description: "Insurance advisory services",
    is_active: true,
    is_paid: false
  },
  mutual_funds: {
    display_name: "Mutual Funds",
    description: "Mutual funds investment services",
    is_active: true,
    is_paid: false
  },
  PMS: {
    display_name: "Portfolio Management",
    description: "Portfolio management services",
    is_active: true,
    is_paid: false
  },
  AIF: {
    display_name: "Alternative Investment Fund",
    description: "AIF investment services",
    is_active: true,
    is_paid: false
  },
  others: {
    display_name: "Other Services",
    description: "Miscellaneous services",
    is_active: true,
    is_paid: false
  }
};

// Helper functions for service type management
export const isServiceTypePaid = (serviceType: ServiceType): boolean => {
  return SERVICE_TYPE_CONFIGS[serviceType]?.is_paid || false;
};

export const getPaidServiceTypes = (): ServiceType[] => {
  return Object.entries(SERVICE_TYPE_CONFIGS)
    .filter(([_, config]) => config.is_paid)
    .map(([serviceType, _]) => serviceType as ServiceType);
};

export const getFreeServiceTypes = (): ServiceType[] => {
  return Object.entries(SERVICE_TYPE_CONFIGS)
    .filter(([_, config]) => !config.is_paid)
    .map(([serviceType, _]) => serviceType as ServiceType);
};

export const customerHasPaidServices = (serviceTypes: ServiceType[]): boolean => {
  return serviceTypes.some(serviceType => isServiceTypePaid(serviceType));
};

// Lead status types
export type TrainingLeadStatus = 'new' | 'not_connected' | 'follow_up' | 'ready_to_attend' | 'attended';
export type WealthLeadStatus = 'new' | 'not_connected' | 'follow_up' | 'interested' | 'consultation_done';

// Customer status types
export type TrainingCustomerStatus = 'email_sent' | 'form_filled' | 'payment_made' | 'documents_submitted' | 'classes_started' | 'completed';
export type WealthCustomerStatus = 'email_sent' | 'form_filled' | 'documents_submitted' | 'account_started' | 'initial_investment' | 'active';
// Combine customer status types
export type CustomerStatus = TrainingCustomerStatus | WealthCustomerStatus;

export const CustomerStatusEnum = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended"
} as const;

// Define payment type
export type PaymentType = 'full_payment' | 'partial_payment' | 'card' | 'bank_transfer' | 'cash' | 'installment';

// Define renewal status type
export type RenewalStatus = 'renewed' | 'expired' | 'pending' | 'cancelled';

// Define RenewalHistory type
export interface RenewalHistory {
  date: Date;
  amount?: number;
  status: RenewalStatus;
  notes?: string;
  nextRenewalDate?: Date;
}

// Define review status type
export type ReviewStatus = 'completed' | 'scheduled' | 'cancelled' | 'postponed';

// Define review type
export type ReviewType = 'regular' | 'follow_up' | 'annual' | 'quarterly' | 'special';

// Define ReviewHistory type
export interface ReviewHistory {
  id: string;
  customerId: string;
  reviewDate: Date;
  reviewRemarks?: string;
  nextReviewDate?: Date;
  reviewStatus: ReviewStatus;
  reviewType: ReviewType;
  reviewScore?: number; // 1-5 rating
  actionItems?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Define a type for Communication History entries
export interface HistoryEntry {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note' | 'remark';
  leadId?: string;
  customerId?: string;
  notes?: string;
  createdBy: string;
  createdByName?: string; // User name from API
  date: Date;
  duration?: number;
  callStatus?: 'completed' | 'missed' | 'cancelled';
  recordingData?: string;
  recordingUrl?: string;
  recipient?: string;
  emailSubject?: string;
  emailBody?: string;
  recipientName?: string;
  remarkText?: string;
  // Optional remark category from communication_records.remark_type
  remarkType?: 'call' | 'meeting' | 'personal' | 'follow_up' | 'general' | 'email' | 'whatsapp' | 'other';
}

// --- Permission Types ---
export type DataAccessScope = 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
export type CommunicationAccessScope = 'all' | 'assignedContacts' | 'created' | 'none';
export type UserViewScope = 'all' | 'subordinates' | 'none';

export interface UserPermissions {
  // Old flat structure
  viewLeads?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  createLeads?: boolean;
  editLeads?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  deleteLeads?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  assignLeads?: boolean;

  // New nested structure
  leads?: {
    view?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    create?: boolean;
    edit?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    delete?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    assign?: boolean;
  };

  // Customers - old flat structure
  viewCustomers?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  createCustomers?: boolean;
  editCustomers?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  deleteCustomers?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  assignCustomers?: boolean;
  manageRenewals?: boolean;

  // Customers - new nested structure
  customers?: {
    view?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    create?: boolean;
    edit?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    delete?: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
    assign?: boolean;
  };

  // Communications
  viewCommunications: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none';
  addCommunications: boolean;
  playRecordings: boolean;
  downloadRecordings: boolean;

  // User Management
  viewUsers: 'all' | 'assigned' | 'created' | 'subordinates' | 'none';
  createAdmin: boolean;
  createEmployee: boolean;
  editUserPermissions: boolean;
  deleteUser: boolean;

  // System Level
  clearSystemData: boolean;

  // Service Type Access
  allowedServiceTypes: ServiceType[];
}
// --- End Permission Types ---

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  position?: string; // Legacy field - will be deprecated
  positionId?: string; // New UUID reference to positions table
  positionDetails?: Position; // Populated position object when needed
  permissions: UserPermissions;
  createdAt: Date;
  createdBy?: string; // Admin who created this user

  // --- Fields for RBAC & User Management ---
  createdByAdminId?: string | null;    // NEW: ID of the Admin who created this user (if applicable)
  employeeCreationLimit?: number | null; // NEW: Max employees an Admin can create (null for Dev/Employee)
  // --- End New Fields ---

  assignedLeads?: string[];
  serviceTypeAccess?: ServiceType[];
  google_id?: string | null;
  logoUrl?: string;
}

export interface FollowUp {
  id: string;
  date: Date;
  notes: string;
  nextCallDate: Date;
  leadId?: string;
  customerId?: string;
  createdBy: string;
}

export type LeadType = 'hot' | 'warm' | 'cold' | 'not_contacted';

export interface Lead {
  id: string | number;
  name: string;
  mobile: string;
  email: string;
  city: string;
  aum?: number;
  company?: string;
  assignedTo?: string;
  createdBy?: string;
  serviceTypes: ServiceType[];
  status: TrainingLeadStatus | WealthLeadStatus;
  lead_status: LeadType;
  lastWebinarDate?: Date;
  createdAt: Date;
  followUps: FollowUp[];
  leadSource?: string;
  referredBy?: string;
  communicationHistory?: HistoryEntry[];
  // New optional columns
  income?: number;
  profession?: string;
  hobbies?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  mobile: string;
  city: string;
  serviceTypes: ServiceType[];
  status: string;
  assignedTo: string;
  startDate: Date;
  createdAt: Date;
  createdBy?: string;
  leadId?: string | number;
  paymentType?: PaymentType;
  paymentStatus?: 'completed' | 'not_completed';
  aum?: number;
  nextRenewal?: Date;
  nextReview?: Date;
  reviewRemarks?: string;
  batchNo?: string;
  dob?: Date;
  address?: string;
  company?: string;
  engagementFlags?: {
    welcomeEmail: boolean;
    community: boolean;
    calls: boolean;
  };
  followUps?: FollowUp[];
  renewalHistory?: RenewalHistory[];
  reviewHistory?: ReviewHistory[];
  communicationHistory?: HistoryEntry[];
  // New optional columns
  income?: number;
  profession?: string;
  hobbies?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  role: Role | null;
}

// Types for Authentication API calls
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>;
  token: string;
}

// --- Default Permission Constants ---
export const DEFAULT_DEVELOPER_PERMISSIONS: Required<UserPermissions> = {
  // Legacy flat structure
  viewLeads: 'all', createLeads: true, editLeads: 'all', deleteLeads: 'all', assignLeads: true,
  viewCustomers: 'all', createCustomers: true, editCustomers: 'all', deleteCustomers: 'all', assignCustomers: true, manageRenewals: true,
  viewCommunications: 'all', addCommunications: true, playRecordings: true, downloadRecordings: true,
  viewUsers: 'all', createAdmin: true, createEmployee: true, editUserPermissions: true, deleteUser: true, 
  clearSystemData: true,
  allowedServiceTypes: ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'],
  
  // New nested structure
  leads: {
    view: 'all',
    create: true,
    edit: 'all',
    delete: 'all',
    assign: true
  },
  customers: {
    view: 'all',
    create: true,
    edit: 'all',
    delete: 'all',
    assign: true
  }
};

export const DEFAULT_ADMIN_PERMISSIONS: Required<UserPermissions> = {
  // Legacy flat structure
  viewLeads: 'created', createLeads: true, editLeads: 'created', deleteLeads: 'created', assignLeads: true,
  viewCustomers: 'subordinates', createCustomers: true, editCustomers: 'created', deleteCustomers: 'created', assignCustomers: true, manageRenewals: true,
  
  // New nested structure
  leads: {
    view: 'created',
    create: true,
    edit: 'created',
    delete: 'created',
    assign: true
  },
  customers: {
    view: 'subordinates',
    create: true,
    edit: 'created',
    delete: 'created',
    assign: true
  },
  viewCommunications: 'created', addCommunications: true, playRecordings: true, downloadRecordings: true,
  viewUsers: 'subordinates', createAdmin: true, createEmployee: true, editUserPermissions: true, deleteUser: true,
  clearSystemData: false,
  allowedServiceTypes: ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others']
};

export const DEFAULT_EMPLOYEE_PERMISSIONS: UserPermissions = {
  // Leads permissions - can manage own and assigned leads but NOT delete
  viewLeads: 'own', createLeads: true, editLeads: 'own', deleteLeads: 'none', assignLeads: false,
  // Customers permissions - can manage own and assigned customers but NOT delete
  viewCustomers: 'own', createCustomers: true, editCustomers: 'own', deleteCustomers: 'none', assignCustomers: false, manageRenewals: true,
  // Communications permissions - can manage communications for own contacts
  viewCommunications: 'own', addCommunications: true, playRecordings: true, downloadRecordings: false,
  // User management permissions - restricted
  viewUsers: 'none', createAdmin: false, createEmployee: false, editUserPermissions: false, deleteUser: false,
  clearSystemData: false,
  allowedServiceTypes: ['training'] // Default to training only for new employees
};
// --- End Default Permission Constants ---

export interface CommunicationRecord {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'other';
  date: Date;
  notes: string;
  related_follow_up_id?: string;
  created_by: string;
  lead_id?: string;
  customer_id?: string;
  duration?: number;
  call_status?: 'completed' | 'missed' | 'cancelled';
  recording_url?: string;
  email_subject?: string;
  email_body?: string;
  parent_email_id?: string;
  is_reply?: boolean;
  sender_name?: string;
  recipient_email?: string;
}

export interface AuthUserInfo {
  id: string;
  role: Role;
  permissions: UserPermissions;
}
