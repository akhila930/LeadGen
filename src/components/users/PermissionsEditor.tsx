import React, { useState } from 'react';
import { User, UserPermissions, ServiceType } from '@/types';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

// Database permission structure (nested)
interface DatabasePermissions {
  viewUsers?: boolean;
  createEmployee?: boolean;
  createAdmin?: boolean;
  editUserPermissions?: boolean;
  deleteUser?: boolean;
  leads?: {
    view?: string;
    create?: boolean;
    edit?: string;
    delete?: string;
    assign?: boolean;
    convert?: boolean;
    import?: boolean;
  };
  customers?: {
    view?: string;
    create?: boolean;
    edit?: string;
    delete?: string;
    assign?: boolean;
    import?: boolean;
  };
  communications?: {
    view?: string;
    create?: boolean;
    edit?: string;
    delete?: string;
  };
  followUps?: {
    view?: string;
    create?: boolean;
    edit?: string;
    delete?: string;
  };
  users?: {
    view?: string;
    create?: boolean;
    edit?: string;
    delete?: boolean;
  };
  renewals?: {
    view?: string;
    manage?: string;
  };
}

// Convert database permissions to flat structure
const convertFromDatabase = (dbPermissions: any): UserPermissions => {
  if (!dbPermissions) {
    return {
      viewLeads: 'none',
      createLeads: false,
      editLeads: 'none',
      deleteLeads: 'none',
      assignLeads: false,
      viewCustomers: 'none',
      createCustomers: false,
      editCustomers: 'none',
      deleteCustomers: 'none',
      assignCustomers: false,
      manageRenewals: false,
      viewCommunications: 'none',
      addCommunications: false,
      playRecordings: false,
      downloadRecordings: false,
      viewUsers: 'none',
      createEmployee: false,
      createAdmin: false,
      editUserPermissions: false,
      deleteUser: false,
      clearSystemData: false,
      allowedServiceTypes: []
    };
  }

  return {
    // Leads
    viewLeads: dbPermissions.leads?.view || 'none',
    createLeads: dbPermissions.leads?.create || false,
    editLeads: dbPermissions.leads?.edit || 'none',
    deleteLeads: dbPermissions.leads?.delete || 'none',
    assignLeads: dbPermissions.leads?.assign || false,

    // Customers
    viewCustomers: dbPermissions.customers?.view || 'none',
    createCustomers: dbPermissions.customers?.create || false,
    editCustomers: dbPermissions.customers?.edit || 'none',
    deleteCustomers: dbPermissions.customers?.delete || 'none',
    assignCustomers: dbPermissions.customers?.assign || false,
    manageRenewals: dbPermissions.renewals?.manage ? true : false,

    // Communications
    viewCommunications: dbPermissions.communications?.view || 'none',
    addCommunications: dbPermissions.communications?.create || false,
    playRecordings: true, // Default to true for now
    downloadRecordings: true, // Default to true for now

    // Users
    viewUsers: dbPermissions.users?.view || (dbPermissions.viewUsers ? 'all' : 'none'),
    createEmployee: dbPermissions.createEmployee || dbPermissions.users?.create || false,
    createAdmin: dbPermissions.createAdmin || false,
    editUserPermissions: dbPermissions.editUserPermissions || false,
    deleteUser: dbPermissions.deleteUser || dbPermissions.users?.delete || false,

    // System
    clearSystemData: false, // Default to false

    // Service Types - this should come from service_type_access field
    allowedServiceTypes: []
  };
};

// Convert flat structure back to database format
const convertToDatabase = (flatPermissions: UserPermissions): DatabasePermissions => {
  return {
    viewUsers: flatPermissions.viewUsers !== 'none',
    createEmployee: flatPermissions.createEmployee,
    createAdmin: flatPermissions.createAdmin,
    editUserPermissions: flatPermissions.editUserPermissions,
    deleteUser: flatPermissions.deleteUser,
    leads: {
      view: flatPermissions.viewLeads,
      create: flatPermissions.createLeads,
      edit: flatPermissions.editLeads,
      delete: flatPermissions.deleteLeads,
      assign: flatPermissions.assignLeads,
      convert: true, // Default
      import: flatPermissions.assignLeads // Use assign permission for import
    },
    customers: {
      view: flatPermissions.viewCustomers,
      create: flatPermissions.createCustomers,
      edit: flatPermissions.editCustomers,
      delete: flatPermissions.deleteCustomers,
      assign: flatPermissions.assignCustomers,
      import: flatPermissions.assignCustomers // Use assign permission for import
    },
    communications: {
      view: flatPermissions.viewCommunications,
      create: flatPermissions.addCommunications,
      edit: flatPermissions.addCommunications ? 'created' : 'none',
      delete: flatPermissions.addCommunications ? 'created' : 'none'
    },
    followUps: {
      view: flatPermissions.viewCommunications, // Use same as communications
      create: flatPermissions.addCommunications,
      edit: flatPermissions.addCommunications ? 'created' : 'none',
      delete: flatPermissions.addCommunications ? 'created' : 'none'
    },
    users: {
      view: flatPermissions.viewUsers,
      create: flatPermissions.createEmployee,
      edit: flatPermissions.editUserPermissions ? 'subordinates' : 'none',
      delete: flatPermissions.deleteUser
    },
    renewals: {
      view: flatPermissions.viewCustomers,
      manage: flatPermissions.manageRenewals ? flatPermissions.viewCustomers : 'none'
    }
  };
};

interface PermissionsEditorProps {
  user: User;
  onUpdatePermissions: (permissions: any) => void;
  onClose?: () => void;
}

const SERVICE_TYPES: { value: ServiceType; label: string }[] = [
  { value: "training", label: "Training" },
  { value: "wealth", label: "Wealth" },
  { value: "equity", label: "Equity" },
  { value: "insurance", label: "Insurance" },
  { value: "mutual_funds", label: "Mutual Funds" },
  { value: "PMS", label: "PMS" },
  { value: "AIF", label: "AIF" },
  { value: "others", label: "Others" }
];

export function PermissionsEditor({ user, onUpdatePermissions, onClose }: PermissionsEditorProps) {
  const [currentPermissions, setCurrentPermissions] = useState<UserPermissions>(() => {
    // Convert database permissions to flat structure
    return convertFromDatabase(user.permissions);
  });

  const [currentServiceTypes, setCurrentServiceTypes] = useState<ServiceType[]>(() => {
    return Array.isArray(user.serviceTypeAccess) ? user.serviceTypeAccess : [];
  });

  const handleScopeChange = (permission: keyof UserPermissions, value: string) => {
    const newPermissions = {
      ...currentPermissions,
      [permission]: value
    };
    setCurrentPermissions(newPermissions);

    // Convert to database format before sending
    const dbPermissions = convertToDatabase(newPermissions);
    onUpdatePermissions(dbPermissions);
  };

  const handleBooleanChange = (permission: keyof UserPermissions, value: boolean) => {
    const newPermissions = {
      ...currentPermissions,
      [permission]: value
    };
    setCurrentPermissions(newPermissions);

    // Convert to database format before sending
    const dbPermissions = convertToDatabase(newPermissions);
    onUpdatePermissions(dbPermissions);
  };

  const handleServiceTypeChange = (serviceType: ServiceType, checked: boolean) => {
    const newServiceTypes = checked
      ? [...currentServiceTypes, serviceType]
      : currentServiceTypes.filter(st => st !== serviceType);

    setCurrentServiceTypes(newServiceTypes);

    // Convert permissions to database format and send update
    const dbPermissions = convertToDatabase(currentPermissions);
    onUpdatePermissions({ ...dbPermissions, serviceTypes: newServiceTypes });
  };

  const renderScopeSelect = (permission: keyof UserPermissions, label: string) => (
    <div className="flex items-center justify-between py-2">
      <Label htmlFor={permission}>{label}</Label>
      <Select
        value={currentPermissions[permission] as string}
        onValueChange={(value) => handleScopeChange(permission, value)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select scope" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">None</SelectItem>
          <SelectItem value="created">Created by me</SelectItem>
          <SelectItem value="assigned">Assigned to me</SelectItem>
          <SelectItem value="own">Own (Created or Assigned)</SelectItem>
          <SelectItem value="subordinates">Subordinates</SelectItem>
          <SelectItem value="all">All</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const renderBooleanSwitch = (permission: keyof UserPermissions, label: string) => (
    <div className="flex items-center justify-between py-2">
      <Label htmlFor={permission}>{label}</Label>
      <Switch
        id={permission}
        checked={currentPermissions[permission] as boolean}
        onCheckedChange={(checked) => handleBooleanChange(permission, checked)}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Leads</h3>
        {renderScopeSelect('viewLeads', 'View Leads')}
        {renderBooleanSwitch('createLeads', 'Create Leads')}
        {renderScopeSelect('editLeads', 'Edit Leads')}
        {renderScopeSelect('deleteLeads', 'Delete Leads')}
        {renderBooleanSwitch('assignLeads', 'Assign Leads')}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Customers</h3>
        {renderScopeSelect('viewCustomers', 'View Customers')}
        {renderBooleanSwitch('createCustomers', 'Create Customers')}
        {renderScopeSelect('editCustomers', 'Edit Customers')}
        {renderScopeSelect('deleteCustomers', 'Delete Customers')}
        {renderBooleanSwitch('assignCustomers', 'Assign Customers')}
        {renderBooleanSwitch('manageRenewals', 'Manage Renewals')}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Communications</h3>
        {renderScopeSelect('viewCommunications', 'View Communications')}
        {renderBooleanSwitch('addCommunications', 'Add Communications')}
        {renderBooleanSwitch('playRecordings', 'Play Recordings')}
        {renderBooleanSwitch('downloadRecordings', 'Download Recordings')}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">User Management</h3>
        {renderScopeSelect('viewUsers', 'View Users')}
        {renderBooleanSwitch('createEmployee', 'Create Employee')}
        {renderBooleanSwitch('createAdmin', 'Create Admin')}
        {renderBooleanSwitch('editUserPermissions', 'Edit User Permissions')}
        {renderBooleanSwitch('deleteUser', 'Delete User')}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">System</h3>
        {renderBooleanSwitch('clearSystemData', 'Clear System Data')}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Service Types</h3>
        <div className="grid grid-cols-2 gap-4">
          {SERVICE_TYPES.map(({ value, label }) => (
            <div key={value} className="flex items-center space-x-2">
              <Switch
                id={value}
                checked={currentServiceTypes.includes(value)}
                onCheckedChange={(checked) => handleServiceTypeChange(value, checked)}
              />
              <Label htmlFor={value}>{label}</Label>
            </div>
          ))}
        </div>
      </div>


    </div>
  );
} 