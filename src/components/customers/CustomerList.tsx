import { useState } from 'react';
import { Table, TableBody } from '@/components/ui/table';
import { useCRM } from '@/context/hooks';
import { Customer, ServiceType, User } from '@/types';
import { ExportService } from '@/services/exportService';
import { AddCustomerDialog } from './AddCustomerDialog';
import { EditCustomerDialog } from './EditCustomerDialog';
import { BulkUploadDialog } from '../import/BulkUploadDialog';
import { FollowUpDialog } from '../follow-ups/FollowUpDialog';
import { SendEmailDialog } from '../email/SendEmailDialog';
import { RenewalManagementDialog } from './RenewalManagementDialog';
import { CallDialog } from '../communication/CallDialog';
import { CommunicationHistory } from '../communication/CommunicationHistory';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from '@/hooks/use-toast';
import { CustomerActions } from './list/CustomerActions';
import { CustomerFilters } from './list/CustomerFilters';
import { CustomerTableHeader } from './list/CustomerTableHeader';
import { CustomerTableRow } from './list/CustomerTableRow';
import { AddRemarkForm } from '../remarks/AddRemarkForm';
import { FileText, MessageSquare, RefreshCw, Search } from 'lucide-react';
import React from 'react';
import { WhatsAppDialog } from '../communication/WhatsAppDialog';
import { ManageReviewDialog } from "./ManageReviewDialog";

export function CustomerList() {
  console.log("🚨 [CustomerList] Component rendered");
  const {
    customers,
    users,
    currentUser,
    getCustomersByAssignee,
    deleteCustomer,
    hasServiceTypeAccess,
    developerAdminFilterId,
    developerEmployeeFilterId,
    adminEmployeeFilterId,
    setDeveloperAdminFilter,
    setAdminEmployeeFilter,
    fetchCustomers
  } = useCRM();
  console.log("🚨 [CustomerList] Context data - customers:", customers, "currentUser:", currentUser);
  const { toast } = useToast();
  
  // Define all service types
  const serviceTypes: ServiceType[] = ["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"];

  const [filter, setFilter] = useState<'all' | ServiceType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isRenewalDialogOpen, setIsRenewalDialogOpen] = useState(false);
  const [isCallDialogOpen, setIsCallDialogOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAddRemarkOpen, setIsAddRemarkOpen] = useState(false);
  const [whatsappDialogOpen, setWhatsappDialogOpen] = useState(false);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // --- Subordinate IDs Calculation (for Developer filter) ---
  const subordinateIds = React.useMemo(() => {
    if (!developerAdminFilterId) return [];
    return users
      .filter(user =>
        (user.role === 'employee' ||
         user.role === 'relationship_manager' ||
         user.role === 'operations_executive' ||
         user.role === 'accountant' ||
         user.role === 'senior_sales_manager' ||
         user.role === 'junior_sales_manager' ||
         user.role === 'manager' ||
         user.role === 'executive') &&
        user.createdByAdminId === developerAdminFilterId
      )
      .map(user => user.id);
  }, [developerAdminFilterId, users]);
  // --- End Subordinate IDs Calculation ---

  const getVisibleCustomers = () => {
    console.log("[CustomerList] Current User:", currentUser, "DeveloperAdminFilterId:", developerAdminFilterId, "DeveloperEmployeeFilterId:", developerEmployeeFilterId, "AdminEmployeeFilterId:", adminEmployeeFilterId);
    console.log("[CustomerList] All Customers from context:", customers);
    console.log("[CustomerList] Customer serviceTypes check:", customers.map(c => ({ name: c.name, serviceTypes: c.serviceTypes })));

    // Apply Developer Admin/Employee Filter if active
    if (currentUser?.role === 'developer' && developerAdminFilterId) {
      let relevantUserIds: string[];

      if (developerEmployeeFilterId) {
        // If specific employee is selected, show only that employee's data
        relevantUserIds = [developerEmployeeFilterId];
        console.log("[CustomerList] Developer Employee Filter Active. Employee ID:", developerEmployeeFilterId);
      } else {
        // If only admin is selected, show admin + all subordinates
        relevantUserIds = [developerAdminFilterId, ...subordinateIds];
        console.log("[CustomerList] Developer Admin Filter Active. Admin ID:", developerAdminFilterId, "Relevant User IDs (Admin + Subordinates):", relevantUserIds);
      }

      const devFilteredCustomers = customers.filter(customer => {
        // First check if customer belongs to the selected admin/employee
        const belongsToSelectedUser = relevantUserIds.includes(customer.createdBy || '') || relevantUserIds.includes(customer.assignedTo || '');
        if (!belongsToSelectedUser) return false;
        
        // For developer filters, show all customers of the selected user (no service type filtering)
        // since developer has access to all service types
        return true;
      });
      console.log("[CustomerList] Customers after Developer Filter (before UI service type filter):", devFilteredCustomers);
      return devFilteredCustomers;
    }

    // Apply Admin Employee Filter if active
    if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      const adminFilteredCustomers = customers.filter(customer => {
        // First check if customer belongs to the selected employee
        const belongsToSelectedEmployee = customer.createdBy === adminEmployeeFilterId || customer.assignedTo === adminEmployeeFilterId;
        if (!belongsToSelectedEmployee) return false;
        
        // For admin employee filters, show all customers of the selected employee
        // but still apply service type filtering based on admin's access
        const customerServiceTypes = customer.serviceTypes || [];
        
        // If customer has no service types, include them by default
        if (customerServiceTypes.length === 0) return true;
        
        // If customer has service types, check if admin has access to at least one
        return customerServiceTypes.some(type => hasServiceTypeAccess(type));
      });
      console.log("[CustomerList] Customers after Admin Employee Filter (before UI service type filter):", adminFilteredCustomers);
      return adminFilteredCustomers;
    }

    // Original logic for other roles or no filter
    let assignedCustomers = customers;

    if (currentUser?.role === 'employee') {
      // For employees, get customers they created OR are assigned to, with service type filtering
      assignedCustomers = customers.filter(customer => {
        // First check if customer belongs to this employee
        const belongsToEmployee = customer.createdBy === currentUser.id || customer.assignedTo === currentUser.id;
        if (!belongsToEmployee) return false;
        
        // Then check service type access
        const customerServiceTypes = customer.serviceTypes || [];
        
        // If customer has no service types, include them by default
        if (customerServiceTypes.length === 0) return true;
        
        // If customer has service types, check if employee has access to at least one
        return customerServiceTypes.some(type => hasServiceTypeAccess(type));
      });
      console.log("[CustomerList] Employee customers (created by or assigned to, with service type filter):", assignedCustomers);
    } else if (currentUser?.role === 'admin') {
      // For admin users (no filter applied), show customers created by or assigned to the admin
      // with service type filtering (or no service types)
      assignedCustomers = customers.filter(customer => {
        // First check if customer belongs to this admin
        const belongsToAdmin = customer.createdBy === currentUser.id || customer.assignedTo === currentUser.id;
        if (!belongsToAdmin) return false;
        
        // Then check service type access
        const customerServiceTypes = customer.serviceTypes || [];
        
        // If customer has no service types, include them by default
        if (customerServiceTypes.length === 0) return true;
        
        // If customer has service types, check if admin has access to at least one
        return customerServiceTypes.some(type => hasServiceTypeAccess(type));
      });
      console.log("[CustomerList] Admin customers (assigned/created by admin with service type filter):", assignedCustomers);
    } else if (currentUser?.role === 'developer') {
      // For developer users (no filter applied), show all customers
      assignedCustomers = customers;
      console.log("[CustomerList] Developer customers (all customers):", assignedCustomers);
    }

    return assignedCustomers;
  };

  const myCustomers = getVisibleCustomers();

  // Apply service type filter and search
  const filteredCustomers = React.useMemo(() => {
    let customers = myCustomers;
    
    // Apply service type filter
    if (filter !== 'all') {
      customers = customers.filter(customer => 
        customer.serviceTypes && 
        customer.serviceTypes.includes(filter)
      );
    }
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      customers = customers.filter(customer => 
        (customer.name?.toLowerCase().includes(query)) ||
        (customer.email?.toLowerCase().includes(query)) ||
        (customer.mobile?.toLowerCase().includes(query)) ||
        (customer.company?.toLowerCase().includes(query)) ||
        (customer.status?.toLowerCase().includes(query))
      );
    }
    
    return customers;
  }, [myCustomers, filter, searchQuery]);

  console.log("[CustomerList] Filtered by service type:", filter, filteredCustomers);

  const getUserNameById = (userId: string): string => {
    const user = users.find(user => user.id === userId);
    // Only include position if it exists
    return user ? (user.position ? `${user.name} (${user.position})` : user.name) : "Unknown"; 
  };

  // Bulk selection helpers
  const allVisibleSelected = filteredCustomers.length > 0 && filteredCustomers.every(c => selectedIds.has(c.id));
  const someSelected = filteredCustomers.some(c => selectedIds.has(c.id));
  const toggleSelectAll = (checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      filteredCustomers.forEach(c => next.add(c.id));
    } else {
      filteredCustomers.forEach(c => next.delete(c.id));
    }
    setSelectedIds(next);
  };
  const toggleRow = (id: string | number, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id); else next.delete(id);
    setSelectedIds(next);
  };
  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      try { await deleteCustomer(id); } catch (e) { console.error('Bulk delete error for', id, e); }
    }
    setSelectedIds(new Set());
  };

  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'email_sent':
        return 'outline';
      case 'form_filled':
        return 'secondary';
      case 'payment_made':
      case 'account_started':
        return 'secondary';
      case 'documents_submitted':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'email_sent':
        return 'border-info text-info-dark';
      case 'form_filled':
        return 'bg-info-light text-info-dark';
      case 'payment_made':
      case 'account_started':
        return 'bg-success-light text-success-dark';
      case 'documents_submitted':
        return 'bg-warning-light text-warning-dark';
      default:
        return '';
    }
  };

  const getRenewalStatus = (nextRenewal?: Date) => {
    if (!nextRenewal) return { status: 'unknown', label: 'Unknown' };
    
    const now = new Date();
    const renewalDate = new Date(nextRenewal);
    const daysUntilRenewal = Math.floor((renewalDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilRenewal < 0) {
      return { status: 'expired', label: 'Expired' };
    } else if (daysUntilRenewal <= 30) {
      return { status: 'upcoming', label: 'Soon' };
    } else {
      return { status: 'active', label: `${daysUntilRenewal} days` };
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEditCustomerOpen(true);
  };

  const handleAddFollowUp = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsFollowUpOpen(true);
  };

  const handleEmail = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEmailDialogOpen(true);
  };

  const handleDeleteConfirm = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDeleteConfirmOpen(true);
  };

  const handleManageRenewal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsRenewalDialogOpen(true);
  };

  const handleManageReview = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsReviewDialogOpen(true);
  };

  const handleMakeCall = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsCallDialogOpen(true);
  };

  const handleViewHistory = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsHistoryOpen(true);
  };

  const handleAddRemark = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsAddRemarkOpen(true);
  };

  const handleWhatsappClick = (customer: Customer) => {
    setSelectedCustomer(customer);
    setWhatsappDialogOpen(true);
  };

  const handleDeleteCustomer = () => {
    if (selectedCustomer) {
      deleteCustomer(selectedCustomer.id);
      setIsDeleteConfirmOpen(false);

      toast({
        title: "Customer deleted",
        description: `${selectedCustomer.name} has been removed from the system.`,
      });
    }
  };

  const handleDownloadCustomers = () => {
    // Use the already filtered customers that are currently displayed
    ExportService.exportCustomers(filteredCustomers, `customers_export_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleRefreshCustomers = async () => {
    setIsRefreshing(true);
    try {
      await fetchCustomers(developerAdminFilterId);
    } catch (error) {
      console.error('Error refreshing customers:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // --- Permission Check Functions --- TODO: Move to a helper/context?
  const checkScopePermission = (
    scope: 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none' | undefined,
    entity: { assignedTo?: string | null, createdBy?: string | null },
    userId: string
  ): boolean => {
    if (!scope || scope === 'none') return false;
    if (scope === 'all') return true;
    if (scope === 'assigned' && entity.assignedTo === userId) return true;
    if (scope === 'created' && entity.createdBy === userId) return true;
    if (scope === 'own' && (entity.assignedTo === userId || entity.createdBy === userId)) return true;
    // Simplified frontend check for subordinates (backend enforces fully)
    if (scope === 'subordinates' && currentUser?.role === 'admin') return true;
    return false;
  };

  const checkBooleanPermission = (permission?: boolean): boolean => {
    return permission ?? false;
  };
  // --- End Permission Check Functions ---

  // --- Define permissions based on currentUser ---
  const canCreateCustomers = checkBooleanPermission(currentUser?.permissions?.customers?.create) ||
                             (currentUser?.role === 'employee' && currentUser?.permissions?.createCustomers) ||
                             false;
  
  const canEditCustomer = (customer: Customer): boolean => {
    if (!currentUser) return false;
    // If the user can see the customer, they can attempt to edit it.
    // Backend will perform final authorization.
    return true;
  };
  
  const canDeleteCustomerPermission = (customer: Customer): boolean => {
    if (!currentUser) return false;

    // Developers can always delete (frontend gating; backend still enforces RLS)
    if (currentUser.role === 'developer') return true;

    // Support both new nested and legacy flat permission shapes
    const rawDeletePerm = (currentUser.permissions?.customers as any)?.delete ?? (currentUser.permissions as any)?.deleteCustomers;

    // If boolean provided (e.g., developer defaults), treat true as full access
    if (typeof rawDeletePerm === 'boolean') {
      return rawDeletePerm;
    }

    const deleteScope = (rawDeletePerm as 'all' | 'assigned' | 'created' | 'own' | 'subordinates' | 'none') || 'none';
    if (deleteScope === 'none') return false;
    if (deleteScope === 'all') return true;

    // Scoped checks
    if (deleteScope === 'created' && customer.createdBy === currentUser.id) return true;
    if (deleteScope === 'assigned' && customer.assignedTo === currentUser.id) return true;
    if (deleteScope === 'own' && (customer.createdBy === currentUser.id || customer.assignedTo === currentUser.id)) return true;

    if (deleteScope === 'subordinates' && currentUser.role === 'admin') {
      if (customer.createdBy === currentUser.id) return true;
      if (customer.assignedTo) {
        const assignedUser = users.find(u => u.id === customer.assignedTo);
        if (assignedUser && assignedUser.createdByAdminId === currentUser.id) return true;
      }

      // Some legacy rows might miss ownership references; allow admin under subordinates scope
      if (!customer.createdBy && !customer.assignedTo) return true;
    }

    return false;
  };
  
  const canCommunicateWithCustomer = (customer: Customer): boolean => {
    if (!currentUser) return false;
    // If the user can see the customer, they can attempt to communicate.
    // Backend/service will handle actual communication capabilities.
    return true;
  };
  
  const canManageRenewalPermission = (customer: Customer): boolean => {
    if (!currentUser) return false;
    // If the user can see the customer, they can attempt to manage renewals.
    // Backend will perform final authorization.
    return true;
  };
  
   const canManageReviewPermission = (customer: Customer): boolean => {
    if (!currentUser) return false;
    // If the user can see the customer, they can attempt to manage reviews.
    // Backend will perform final authorization.
    return true;
  };
  // --- End Define permissions ---

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Customers</h2>
          <p className="text-muted-foreground">
            {currentUser?.role === 'employee' ? 'Your assigned customers' : 'Accessible customers in the system'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <Button variant="destructive" onClick={handleBulkDelete}>
              Delete Selected ({selectedIds.size})
            </Button>
          )}
          <CustomerActions
          onAddCustomer={() => setIsAddCustomerOpen(true)}
          onBulkUpload={() => setIsBulkUploadOpen(true)}
          onDownload={handleDownloadCustomers}
          onRefresh={handleRefreshCustomers}
          currentUserRole={currentUser?.role || ''}
          canCreateCustomers={canCreateCustomers}
          isRefreshing={isRefreshing}
          />
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search customers by name, email, phone, company, status, or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        {searchQuery && (
          <p className="text-xs text-muted-foreground">
            {filteredCustomers.length} customer{filteredCustomers.length !== 1 ? 's' : ''} found
          </p>
        )}
      </div>

      <div className="flex space-x-2">
        <Button 
          variant={filter === 'all' ? 'default' : 'outline'} 
          onClick={() => setFilter('all')}
        >
          All
        </Button>
        {serviceTypes.filter(type => hasServiceTypeAccess(type)).map(type => (
          <Button
            key={type}
            variant={filter === type ? 'default' : 'outline'}
            onClick={() => setFilter(type)}
            className={`capitalize ${filter === type ? 'bg-primary text-primary-foreground' : ''}`}
          >
            {type.replace('_', ' ')}
          </Button>
        ))}
      </div>

      {/* Display active filter info for developer and admin */}
      {((currentUser?.role === 'developer' && (developerAdminFilterId || developerEmployeeFilterId)) ||
        (currentUser?.role === 'admin' && adminEmployeeFilterId)) && (
        <div className="mb-4 flex items-center justify-between p-3 bg-secondary rounded-md">
          <div className="text-sm text-secondary-foreground">
            {currentUser?.role === 'developer' && developerEmployeeFilterId ? (
              <p>
                Showing data for Employee: <strong>{users.find(u => u.id === developerEmployeeFilterId)?.name || 'Unknown Employee'}</strong>
                {' '}under Admin: <strong>{users.find(u => u.id === developerAdminFilterId)?.name || 'Unknown Admin'}</strong>
              </p>
            ) : currentUser?.role === 'developer' && developerAdminFilterId ? (
              <p>
                Showing data for Admin: <strong>{users.find(u => u.id === developerAdminFilterId)?.name || 'Unknown Admin'}</strong> and all employees
              </p>
            ) : currentUser?.role === 'admin' && adminEmployeeFilterId ? (
              <p>
                Showing data for Employee: <strong>{users.find(u => u.id === adminEmployeeFilterId)?.name || 'Unknown Employee'}</strong>
              </p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (currentUser?.role === 'developer') {
                setDeveloperAdminFilter(null);
              } else if (currentUser?.role === 'admin') {
                setAdminEmployeeFilter(null);
              }
            }}
          >
            Clear Filter
          </Button>
        </div>
      )}

      <Table>
        <CustomerTableHeader 
          showAssignedTo={currentUser?.role === 'developer' || currentUser?.role === 'admin'}
          allSelected={allVisibleSelected}
          someSelected={someSelected}
          onToggleAll={(v) => toggleSelectAll(Boolean(v))}
        />
        <TableBody>
          {filteredCustomers.length === 0 ? (
            <tr>
              <td colSpan={(currentUser?.role === 'developer' || currentUser?.role === 'admin') ? 11 : 10} className="text-center p-4">
                No customers found
              </td>
            </tr>
          ) : (
            filteredCustomers.map((customer) => (
              <CustomerTableRow
                key={customer.id}
                customer={customer}
                showAssignedTo={currentUser?.role === 'developer' || currentUser?.role === 'admin'}
                getUserNameById={getUserNameById}
                onEdit={handleEditCustomer}
                onFollowUp={handleAddFollowUp}
                onEmail={handleEmail}
                onRenewal={handleManageRenewal}
                onReview={handleManageReview}
                onCall={handleMakeCall}
                onHistory={() => handleViewHistory(customer)}
                onDelete={handleDeleteConfirm}
                onAddRemark={() => handleAddRemark(customer)}
                onWhatsapp={() => handleWhatsappClick(customer)}
                canEdit={canEditCustomer(customer)}
                canDelete={canDeleteCustomerPermission(customer)}
                canCommunicate={canCommunicateWithCustomer(customer)}
                canManageRenewal={canManageRenewalPermission(customer)}
                canManageReview={canManageReviewPermission(customer)}
                selected={selectedIds.has(customer.id)}
                onToggleSelect={(id, v) => toggleRow(id, v)}
              />
            ))
          )}
        </TableBody>
      </Table>

      <AddCustomerDialog 
        isOpen={isAddCustomerOpen}
        onClose={() => setIsAddCustomerOpen(false)}
      />

      {selectedCustomer && (
        <EditCustomerDialog
          isOpen={isEditCustomerOpen}
          onClose={() => setIsEditCustomerOpen(false)}
          customer={selectedCustomer}
        />
      )}

      {selectedCustomer && (
        <FollowUpDialog
          isOpen={isFollowUpOpen}
          onClose={() => setIsFollowUpOpen(false)}
          customerId={selectedCustomer.id}
        />
      )}

      {selectedCustomer && (
        <SendEmailDialog
          isOpen={isEmailDialogOpen}
          onClose={() => setIsEmailDialogOpen(false)}
          initialRecipientEmail={selectedCustomer.email}
          initialName={selectedCustomer.name}
          entityId={selectedCustomer.id}
          entityType="customer"
        />
      )}

      {selectedCustomer && (
        <RenewalManagementDialog
          isOpen={isRenewalDialogOpen}
          onClose={() => setIsRenewalDialogOpen(false)}
          customer={selectedCustomer}
        />
      )}

      {selectedCustomer && (
        <CallDialog
          isOpen={isCallDialogOpen}
          onClose={() => setIsCallDialogOpen(false)}
          entityId={selectedCustomer.id}
          entityType="customer"
          phoneNumber={selectedCustomer.mobile}
          name={selectedCustomer.name}
        />
      )}

      {selectedCustomer && (
        <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Communication History - {selectedCustomer.name}</DialogTitle>
            </DialogHeader>
            <CommunicationHistory 
              entityId={selectedCustomer.id}
              entityType="customer"
            />
          </DialogContent>
        </Dialog>
      )}

      {selectedCustomer && (
        <Dialog open={isAddRemarkOpen} onOpenChange={setIsAddRemarkOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Remark for {selectedCustomer.name}</DialogTitle>
            </DialogHeader>
            <AddRemarkForm 
              entityType="customer"
              entityId={selectedCustomer.id}
              onRemarkAdded={() => {
                setIsAddRemarkOpen(false);
                // Optionally refresh history here if needed
              }}
              onCancel={() => setIsAddRemarkOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      <BulkUploadDialog
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        defaultTab="customers"
        showTabs={false}
      />

      <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the customer "{selectedCustomer?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCustomer} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <WhatsAppDialog
        isOpen={whatsappDialogOpen}
        onClose={() => setWhatsappDialogOpen(false)}
        customer={selectedCustomer || undefined}
      />

      {selectedCustomer && isReviewDialogOpen && (
        <ManageReviewDialog
          isOpen={isReviewDialogOpen}
          onClose={() => {
            setIsReviewDialogOpen(false);
            setSelectedCustomer(null);
          }}
          customer={selectedCustomer}
        />
      )}
    </div>
  );
}
