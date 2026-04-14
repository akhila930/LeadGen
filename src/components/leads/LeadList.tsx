import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { MoreHorizontal, Calendar, Phone, Plus, UserCheck, FileUp, Edit, Trash, Mail, FileText, Download, RefreshCw, Search } from 'lucide-react';
import { useCRM } from '@/context/hooks';
import { Lead, User, ServiceType } from '@/types';
import { ExportService } from '@/services/exportService';
import { AddLeadDialog } from './AddLeadDialog';
import { EditLeadDialog } from './EditLeadDialog';
import { ConvertToCustomerDialog } from './ConvertToCustomerDialog';
import { BulkUploadDialog } from '../import/BulkUploadDialog';
import { FollowUpDialog } from '../follow-ups/FollowUpDialog';
import { SendEmailDialog } from '../email/SendEmailDialog';
import { CallDialog } from '../communication/CallDialog';
import { CommunicationHistory } from '../communication/CommunicationHistory';
import { AddRemarkForm } from '../remarks/AddRemarkForm';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import React from 'react';
import { cn } from '@/lib/utils';

export function LeadList() {
  const {
    leads,
    users,
    currentUser,
    getLeadsByAssignee,
    deleteLead,
    hasServiceTypeAccess,
    addLead,
    developerAdminFilterId,
    developerEmployeeFilterId,
    adminEmployeeFilterId,
    setDeveloperAdminFilter,
    setAdminEmployeeFilter,
    isLoadingUsers,
    fetchLeads
  } = useCRM();
  
  // Define all service types
  const serviceTypes: ServiceType[] = ["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"];

  // State for dialogs
  const [filter, setFilter] = useState<'all' | ServiceType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [isEditLeadOpen, setIsEditLeadOpen] = useState(false);
  const [isConvertLeadOpen, setIsConvertLeadOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [isCallOpen, setIsCallOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAddRemarkOpen, setIsAddRemarkOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // --- Subordinate IDs Calculation (for Developer filter) ---
  const subordinateIds = React.useMemo(() => {
    if (!developerAdminFilterId || !users) return [];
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

  // Get leads based on user role and service type access
  const getVisibleLeads = () => {
    // Apply Developer Admin/Employee Filter if active
    if (currentUser?.role === 'developer' && developerAdminFilterId) {
      let relevantUserIds: string[];

      if (developerEmployeeFilterId) {
        // If specific employee is selected, show only that employee's data
        relevantUserIds = [developerEmployeeFilterId];
        console.log("[LeadList] Applying Developer Employee filter for Employee ID:", developerEmployeeFilterId);
      } else {
        // If only admin is selected, show admin + all subordinates
        relevantUserIds = [developerAdminFilterId, ...subordinateIds];
        console.log("[LeadList] Applying Developer Admin filter for Admin ID:", developerAdminFilterId, "Relevant User IDs:", relevantUserIds);
      }

      // Filter all leads fetched by context
      return leads.filter(lead =>
        relevantUserIds.includes(lead.createdBy || '') && // Check creator
        // Check if user has access to *any* of the lead's service types
        (lead.serviceTypes || []).some(type => hasServiceTypeAccess(type))
      );
    }

    // Apply Admin Employee Filter if active
    if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      return leads.filter(lead =>
        (lead.createdBy === adminEmployeeFilterId || lead.assignedTo === adminEmployeeFilterId) &&
        (lead.serviceTypes || []).some(type => hasServiceTypeAccess(type))
      );
    }

    // Original logic for other roles or no filter
    let assignedLeads = leads;

    if (currentUser?.role === 'employee') {
      // For employees, get leads they created OR are assigned to
      assignedLeads = leads.filter(lead =>
        lead.createdBy === currentUser.id || lead.assignedTo === currentUser.id
      );
      console.log("[LeadList] Employee leads (created by or assigned to, before service type filter):", assignedLeads);
    }

    // Apply service type filtering for all users, but ensure admins always see their own leads
    const filteredLeads = assignedLeads.filter(lead => {
      // Admins should always see the leads they created or that are assigned to them,
      // even if those leads have service types outside their assigned access.
      if (currentUser?.role === 'admin') {
        if (lead.createdBy === currentUser.id || lead.assignedTo === currentUser.id) {
          return true;
        }
      }

      // Otherwise, enforce service-type access rules
      return (lead.serviceTypes || []).some(type => hasServiceTypeAccess(type));
    });

    console.log("[LeadList] Final leads after service type filtering:", filteredLeads);
    return filteredLeads;
  };

  const myLeads = getVisibleLeads();
  console.log("[LeadList] Leads before final filter:", myLeads);

  // Apply service type filter and search
  const filteredLeads = React.useMemo(() => {
    let leads = myLeads;
    
    // Apply service type filter
    if (filter !== 'all') {
      leads = leads.filter(lead => (lead.serviceTypes || []).includes(filter));
    }
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      leads = leads.filter(lead => 
        (lead.name?.toLowerCase().includes(query)) ||
        (lead.email?.toLowerCase().includes(query)) ||
        (lead.phone?.toLowerCase().includes(query)) ||
        (lead.company?.toLowerCase().includes(query)) ||
        (lead.status?.toLowerCase().includes(query)) ||
        (lead.leadType?.toLowerCase().includes(query))
      );
    }
    
    return leads;
  }, [myLeads, filter, searchQuery]);

  // Sort alphabetically by lead name for display
  const sortedLeads = React.useMemo(() => {
    return [...filteredLeads].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
    );
  }, [filteredLeads]);

  // Get user name by ID
  const getUserNameById = (userId?: string): string => {
    if (!userId || !users) return "Unassigned";
    const user = users.find(user => user.id === userId);
    // Only include position if it exists
    return user ? (user.position ? `${user.name} (${user.position})` : user.name) : "Unknown"; 
  };

  // Show loading state while users are being fetched
  if (isLoadingUsers) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Leads</h2>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <p>Loading leads data...</p>
        </div>
      </div>
    );
  }

  // Status badge color and styles
  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'new':
        return 'secondary';
      case 'not_connected':
        return 'outline';
      case 'follow_up':
        return 'destructive';
      case 'ready_to_attend':
      case 'interested':
        return 'secondary';
      case 'attended':
      case 'consultation_done':
        return 'secondary';
      default:
        return 'default';
    }
  };
  
  // Status badge additional classes for custom colors
  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'new':
        return 'bg-info-light text-info-dark';
      case 'not_connected':
        return 'border-warning text-warning-dark';
      case 'follow_up':
        return '';
      case 'ready_to_attend':
      case 'interested':
        return 'bg-success-light text-success-dark';
      case 'attended':
      case 'consultation_done':
        return 'bg-muted text-muted-foreground';
      default:
        return '';
    }
  };

  // Dialog handlers
  const handleEditLead = (lead: Lead) => {
    setSelectedLead(lead);
    setIsEditLeadOpen(true);
  };

  const handleConvertLead = (lead: Lead) => {
    setSelectedLead(lead);
    setIsConvertLeadOpen(true);
  };

  const handleAddFollowUp = (lead: Lead) => {
    setSelectedLead(lead);
    setIsFollowUpOpen(true);
  };

  const handleSendEmail = (lead: Lead) => {
    setSelectedLead(lead);
    setIsEmailOpen(true);
  };

  const handleMakeCall = (lead: Lead) => {
    setSelectedLead(lead);
    setIsCallOpen(true);
  };

  const handleViewHistory = (lead: Lead) => {
    setSelectedLead(lead);
    setIsHistoryOpen(true);
  };

  const handleAddRemark = (lead: Lead) => {
    setSelectedLead(lead);
    setIsAddRemarkOpen(true);
  };

  const handleDeleteConfirm = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDeleteConfirmOpen(true);
  };

  const handleDeleteLead = () => {
    if (selectedLead) {
      deleteLead(selectedLead.id);
      setIsDeleteConfirmOpen(false);
    }
  };

  // Bulk selection helpers
  const allVisibleSelected = sortedLeads.length > 0 && sortedLeads.every(l => selectedIds.has(l.id));
  const someSelected = sortedLeads.some(l => selectedIds.has(l.id));
  const toggleSelectAll = (checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      sortedLeads.forEach(l => next.add(l.id));
    } else {
      sortedLeads.forEach(l => next.delete(l.id));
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
      try { await deleteLead(id); } catch (e) { console.error('Bulk delete error for', id, e); }
    }
    setSelectedIds(new Set());
  };

  const handleDownloadLeads = () => {
    // Use the already filtered leads that are currently displayed
    ExportService.exportLeads(sortedLeads, `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleRefreshLeads = async () => {
    setIsRefreshing(true);
    try {
      await fetchLeads();
    } catch (error) {
      console.error('Error refreshing leads:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // --- Permission Check Helpers ---
  const canCreateLeads = currentUser?.permissions?.leads?.create ||
                         (currentUser?.role === 'employee' && currentUser?.permissions?.createLeads) ||
                         false;
  const canAssignLeadsFlag = currentUser?.permissions?.leads?.assign || false;

  const canEditLead = (lead: Lead): boolean => {
    if (!currentUser) return false;
    // If the user can see the lead, they can attempt to edit it.
    // Backend will perform final authorization.
    return true; 
  };

  const canDeleteLead = (lead: Lead): boolean => {
    console.log('[DeletePermission] Checking delete permission for lead:', {
      leadId: lead.id,
      leadName: lead.name,
      createdBy: lead.createdBy,
      assignedTo: lead.assignedTo,
      userRole: currentUser?.role,
      userPermissions: currentUser?.permissions,
      newPermissionStructure: currentUser?.permissions?.leads?.delete,
      oldPermissionStructure: currentUser?.permissions?.deleteLeads
    });

    if (!currentUser) {
      console.log('[DeletePermission] No current user found');
      return false;
    }

    // DEVELOPER ROLE CHECK
    if (currentUser.role === 'developer') {
      console.log('[DeletePermission] User is developer - granted full delete access');
      return true;
    }

    // Get delete permission scope - check both new and old permission structures
    const deleteScope = currentUser.permissions?.leads?.delete || currentUser.permissions?.deleteLeads || 'none';
    console.log('[DeletePermission] User delete scope:', deleteScope);

    // No delete permission
    if (deleteScope === 'none') {
      console.log('[DeletePermission] User has no delete permission');
      return false;
    }

    // ADMIN ROLE CHECKS
    if (currentUser.role === 'admin') {
      // Admin with 'all' permission
      if (deleteScope === 'all') {
        console.log('[DeletePermission] Admin has all delete permission');
        return true;
      }

      // Admin with 'subordinates' permission
      if (deleteScope === 'subordinates') {
        // Check if the lead was created by the admin
        const isCreator = lead.createdBy === currentUser.id;
        console.log('[DeletePermission] Is admin the creator?', isCreator);

        // Check if lead creator is admin's subordinate
        const isCreatorSubordinate = lead.createdBy && users.find(u => 
          u.id === lead.createdBy && u.createdByAdminId === currentUser.id
        );
        console.log('[DeletePermission] Is creator a subordinate?', !!isCreatorSubordinate);

        // Check if assignee is admin's subordinate
        const isAssigneeSubordinate = lead.assignedTo && users.find(u => 
          u.id === lead.assignedTo && u.createdByAdminId === currentUser.id
        );
        console.log('[DeletePermission] Is assignee a subordinate?', !!isAssigneeSubordinate);

        if (isCreator || isCreatorSubordinate || isAssigneeSubordinate) {
          console.log('[DeletePermission] Admin can delete - lead is linked to their subordinates or self');
          return true;
        }
      }
    }

    // COMMON PERMISSION CHECKS (for both Admin and Employee)
    
    // Check 'created' scope
    if (deleteScope === 'created' && lead.createdBy === currentUser.id) {
      console.log('[DeletePermission] User can delete - they created this lead');
      return true;
    }

    // Check 'assigned' scope
    if (deleteScope === 'assigned' && lead.assignedTo === currentUser.id) {
      console.log('[DeletePermission] User can delete - lead is assigned to them');
      return true;
    }

    // Check 'own' scope
    if (deleteScope === 'own' && (lead.createdBy === currentUser.id || lead.assignedTo === currentUser.id)) {
      console.log('[DeletePermission] User can delete - lead is owned by them');
      return true;
    }

    console.log('[DeletePermission] No matching delete permission found');
    return false;
  };
  // --- End Permission Check Helpers ---

  // Add helper functions for lead type badge
  const getLeadTypeBadgeVariant = (type: string): 'default' | 'destructive' | 'outline' | 'secondary' => {
    switch (type) {
      case 'hot': return 'destructive';      // red
      case 'warm': return 'outline';         // yellow/gray
      case 'cold': return 'secondary';       // blue/gray
      case 'not_contacted': return 'default';
      default: return 'default';
    }
  };
  const getLeadTypeBadgeClass = (type: string): string => {
    switch (type) {
      case 'hot': return 'bg-red-500 text-white';
      case 'warm': return 'bg-yellow-400 text-black';
      case 'cold': return 'bg-blue-400 text-white';
      case 'not_contacted': return 'bg-gray-300 text-gray-800';
      default: return '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Leads</h2>
          <p className="text-muted-foreground">
            {currentUser?.role === 'employee' ? 'Your assigned leads' : 'All leads in the system'}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={handleRefreshLeads}
            disabled={isRefreshing}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {selectedIds.size > 0 && (
            <Button
              variant="destructive"
              onClick={handleBulkDelete}
            >
              <Trash className="mr-2 h-4 w-4" />
              Delete Selected ({selectedIds.size})
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setIsAddLeadOpen(true)}
            disabled={!canCreateLeads}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Lead
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsBulkUploadOpen(true)}
          >
            <FileUp className="mr-2 h-4 w-4" />
            Bulk Upload
          </Button>
          <Button
            variant="outline"
            onClick={handleDownloadLeads}
          >
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search leads by name, email, phone, company, status, or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        {searchQuery && (
          <p className="text-xs text-muted-foreground">
            {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''} found
          </p>
        )}
      </div>

      <div className="flex space-x-2">
        <Button 
          variant={filter === 'all' ? 'default' : 'outline'} 
          onClick={() => {
            console.log("[LeadList] Setting filter to: all");
            setFilter('all')
          }}
        >
          All
        </Button>
        {serviceTypes.filter(type => hasServiceTypeAccess(type)).map(type => (
          <Button
            key={type}
            variant={filter === type ? 'default' : 'outline'}
            onClick={() => {
              console.log(`[LeadList] Setting filter to: ${type}`);
              setFilter(type)
            }}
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

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <div className={someSelected && !allVisibleSelected ? 'opacity-70' : ''}>
                  <Checkbox
                    checked={allVisibleSelected}
                    onCheckedChange={(v) => toggleSelectAll(Boolean(v))}
                  />
                </div>
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Lead Source</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead>Created By</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Service Types</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedLeads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={13} className="text-center">
                  No leads found
                </TableCell>
              </TableRow>
            ) : (
              sortedLeads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(lead.id)}
                      onCheckedChange={(v) => toggleRow(lead.id, Boolean(v))}
                    />
                  </TableCell>
                  <TableCell>{lead.name}</TableCell>
                  <TableCell>{lead.email}</TableCell>
                  <TableCell>{lead.mobile}</TableCell>
                  <TableCell>{lead.city}</TableCell>
                  <TableCell className="capitalize">{lead.leadSource || '-'}</TableCell>
                  <TableCell>
                    <Badge variant={getLeadTypeBadgeVariant(lead.lead_status)} className={cn('capitalize', getLeadTypeBadgeClass(lead.lead_status))}>
                      {(lead.lead_status ?? 'not_contacted').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(lead.status)} className={cn('capitalize', getStatusBadgeClass(lead.status))}>
                      {lead.status.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>{getUserNameById(lead.assignedTo)}</TableCell>
                  <TableCell>{getUserNameById(lead.createdBy)}</TableCell>
                  <TableCell>{format(new Date(lead.createdAt), 'PP')}</TableCell>
                  <TableCell className="capitalize">
                    {(lead.serviceTypes || []).map(type => type.replace(/_/g, ' ')).join(', ')}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditLead(lead)} disabled={!canEditLead(lead)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAddFollowUp(lead)}>
                          <Calendar className="mr-2 h-4 w-4" />
                          Add follow-up
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleMakeCall(lead)}>
                          <Phone className="mr-2 h-4 w-4" />
                          Call
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleSendEmail(lead)}>
                          <Mail className="mr-2 h-4 w-4" />
                          Send email
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAddRemark(lead)}>
                          <FileText className="mr-2 h-4 w-4" />
                          Add Remark
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleViewHistory(lead)}>
                          <Calendar className="mr-2 h-4 w-4" />
                          View history
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleConvertLead(lead)}>
                          <UserCheck className="mr-2 h-4 w-4" />
                          Convert to Customer
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDeleteConfirm(lead)} disabled={!canDeleteLead(lead)} className="text-destructive focus:text-destructive">
                          <Trash className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add Lead Dialog */}
      {isAddLeadOpen && (
        <AddLeadDialog 
          isOpen={isAddLeadOpen} 
          onClose={() => setIsAddLeadOpen(false)} 
        />
      )}

      {/* Edit Lead Dialog */}
      {selectedLead && isEditLeadOpen && (
        <EditLeadDialog 
          isOpen={isEditLeadOpen} 
          onClose={() => setIsEditLeadOpen(false)} 
          lead={selectedLead} 
        />
      )}

      {/* Convert to Customer Dialog */}
      {selectedLead && (
        <ConvertToCustomerDialog
          isOpen={isConvertLeadOpen}
          onClose={() => setIsConvertLeadOpen(false)}
          lead={selectedLead}
        />
      )}

      {/* Follow-up Dialog */}
      {selectedLead && (
        <FollowUpDialog
          isOpen={isFollowUpOpen}
          onClose={() => setIsFollowUpOpen(false)}
          leadId={selectedLead.id}
        />
      )}

      {/* Email Dialog */}
      {selectedLead && (
        <SendEmailDialog
          isOpen={isEmailOpen}
          onClose={() => setIsEmailOpen(false)}
          initialRecipientEmail={selectedLead.email}
          initialName={selectedLead.name}
          entityId={selectedLead.id}
          entityType="lead"
        />
      )}

      {/* Call Dialog */}
      {selectedLead && (
        <CallDialog
          isOpen={isCallOpen}
          onClose={() => setIsCallOpen(false)}
          entityId={selectedLead.id}
          entityType="lead"
          phoneNumber={selectedLead.mobile}
          name={selectedLead.name}
        />
      )}

      {/* Communication History Dialog */}
      {selectedLead && (
        <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Communication History - {selectedLead.name}</DialogTitle>
            </DialogHeader>
            <CommunicationHistory 
              entityId={selectedLead.id}
              entityType="lead"
              onRemarkAdded={() => {
                setIsAddRemarkOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Add Remark Dialog */}
      {selectedLead && (
        <Dialog open={isAddRemarkOpen} onOpenChange={setIsAddRemarkOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Remark for {selectedLead.name}</DialogTitle>
            </DialogHeader>
            <AddRemarkForm 
              entityType="lead"
              entityId={selectedLead.id}
              onRemarkAdded={() => {
                setIsAddRemarkOpen(false);
                // Optionally refresh history here if needed, although context update might suffice
              }}
              onCancel={() => setIsAddRemarkOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Bulk Upload Dialog */}
      <BulkUploadDialog
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        defaultTab="leads"
        showTabs={false}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the lead "{selectedLead?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedLead(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteLead} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
