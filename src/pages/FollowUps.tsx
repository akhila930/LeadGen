
import { useState } from 'react';
import { format } from 'date-fns';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MoreHorizontal, Check, Clock, CalendarX, UserCircle, Phone, Calendar, AlertCircle, CheckCircle } from 'lucide-react';
import { useCRM } from '@/context/hooks';
import { Lead, Customer, FollowUp as BasicFollowUp } from '@/types';
import { ExtendedFollowUp } from '@/types/followUp';
import { useToast } from '@/hooks/use-toast';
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
import { FollowUpRescheduleDialog } from '@/components/follow-ups/FollowUpRescheduleDialog';
import { CallDialog } from '@/components/communication/CallDialog';
import { followUpService } from '@/services/followUpService';
import { EnhancedPagination } from '@/components/ui/enhanced-pagination';

const ITEMS_PER_PAGE = 10;

export default function FollowUps() {
  const {
    getPendingFollowUps,
    leads,
    customers,
    currentUser,
    markFollowUpAsDone,
    updateLead,
    updateCustomer,
    developerAdminFilterId,
    developerEmployeeFilterId,
    adminEmployeeFilterId,
    users,
  } = useCRM();
  const { toast } = useToast();
  
  const [isMarkAsDoneDialogOpen, setIsMarkAsDoneDialogOpen] = useState(false);
  const [isRescheduleDialogOpen, setIsRescheduleDialogOpen] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState<ExtendedFollowUp | null>(null);
  const [isCallDialogOpen, setIsCallDialogOpen] = useState(false);
  
  // Pagination state for each tab
  const [todayPage, setTodayPage] = useState(1);
  const [overduePage, setOverduePage] = useState(1);
  const [upcomingPage, setUpcomingPage] = useState(1);
  
  // Custom function to filter follow-ups based on user role and admin filter
  const getFilteredFollowUps = (): ExtendedFollowUp[] => {
    console.log('[FollowUps] getFilteredFollowUps called for user role:', currentUser?.role);

    if (currentUser?.role === 'employee') {
      // Employees see follow-ups for leads/customers they created OR are assigned to
      console.log('[FollowUps] Getting follow-ups for employee:', currentUser.id);
      const employeeFollowUps = getPendingFollowUps(currentUser.id);
      console.log('[FollowUps] Employee follow-ups found:', employeeFollowUps.length);
      return employeeFollowUps;
    } else if (currentUser?.role === 'developer' && developerAdminFilterId) {
      // Developer viewing specific admin's data - filter by admin/employee
      // We need to filter leads/customers by admin/employee and then get their follow-ups
      const filteredFollowUps: ExtendedFollowUp[] = [];

      let relevantUserIds: string[];

      if (developerEmployeeFilterId) {
        // If specific employee is selected, show only that employee's data
        relevantUserIds = [developerEmployeeFilterId];
      } else {
        // If only admin is selected, show admin + all subordinates
        const subordinateIds = users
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
        relevantUserIds = [developerAdminFilterId, ...subordinateIds];
      }

      // Filter leads by relevant users (created_by or assigned_to)
      const filteredLeads = leads.filter(lead =>
        relevantUserIds.includes(lead.createdBy || '') || relevantUserIds.includes(lead.assignedTo || '')
      );

      // Filter customers by relevant users (created_by or assigned_to)
      const filteredCustomers = customers.filter(customer =>
        relevantUserIds.includes(customer.createdBy || '') || relevantUserIds.includes(customer.assignedTo || '')
      );

      // Debug logging (can be removed in production)
      console.log('FollowUps: Filtering for admin:', developerAdminFilterId, 'employee:', developerEmployeeFilterId);
      console.log('FollowUps: Filtered leads/customers found:', filteredLeads.length, '/', filteredCustomers.length);

      // Get follow-ups from filtered leads
      filteredLeads.forEach(lead => {
        (lead.followUps || []).forEach(followUp => {
          filteredFollowUps.push({
            ...followUp,
            leadName: lead.name,
            entityType: 'lead',
            entityId: lead.id
          });
        });
      });

      // Get follow-ups from filtered customers
      filteredCustomers.forEach(customer => {
        (customer.followUps || []).forEach(followUp => {
          filteredFollowUps.push({
            ...followUp,
            customerName: customer.name,
            entityType: 'customer',
            entityId: customer.id
          });
        });
      });

      // Sort by date
      filteredFollowUps.sort((a, b) => {
        const dateA = typeof a.nextCallDate === 'string' ? new Date(a.nextCallDate) : a.nextCallDate;
        const dateB = typeof b.nextCallDate === 'string' ? new Date(b.nextCallDate) : b.nextCallDate;
        if (!dateA || isNaN(dateA.getTime()) || !dateB || isNaN(dateB.getTime())) return 0;
        return dateA.getTime() - dateB.getTime();
      });

      return filteredFollowUps;
    } else if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      // Admin viewing specific employee's data
      const adminFilteredFollowUps: ExtendedFollowUp[] = [];

      // Filter leads by employee (created_by or assigned_to)
      const filteredLeads = leads.filter(lead =>
        lead.createdBy === adminEmployeeFilterId || lead.assignedTo === adminEmployeeFilterId
      );

      // Filter customers by employee (created_by or assigned_to)
      const filteredCustomers = customers.filter(customer =>
        customer.createdBy === adminEmployeeFilterId || customer.assignedTo === adminEmployeeFilterId
      );

      // Get follow-ups from admin employee's leads
      filteredLeads.forEach(lead => {
        (lead.followUps || []).forEach(followUp => {
          adminFilteredFollowUps.push({
            ...followUp,
            leadName: lead.name,
            entityType: 'lead',
            entityId: lead.id
          });
        });
      });

      // Get follow-ups from admin employee's customers
      filteredCustomers.forEach(customer => {
        (customer.followUps || []).forEach(followUp => {
          adminFilteredFollowUps.push({
            ...followUp,
            customerName: customer.name,
            entityType: 'customer',
            entityId: customer.id
          });
        });
      });

      // Sort by date
      adminFilteredFollowUps.sort((a, b) => {
        const dateA = typeof a.nextCallDate === 'string' ? new Date(a.nextCallDate) : a.nextCallDate;
        const dateB = typeof b.nextCallDate === 'string' ? new Date(b.nextCallDate) : b.nextCallDate;
        if (!dateA || isNaN(dateA.getTime()) || !dateB || isNaN(dateB.getTime())) return 0;
        return dateA.getTime() - dateB.getTime();
      });

      return adminFilteredFollowUps;
    } else {
      // Admin or developer viewing all data
      return getPendingFollowUps();
    }
  };

  const followUpItems = getFilteredFollowUps();

  // Get the selected admin/employee names for display
  const selectedAdmin = users?.find(user => user.id === developerAdminFilterId);
  const selectedEmployee = users?.find(user => user.id === developerEmployeeFilterId);

  const getFilterDisplayName = () => {
    if (currentUser?.role === 'developer') {
      if (developerEmployeeFilterId && selectedEmployee) {
        return `${selectedEmployee.name} (${selectedAdmin?.name || 'Unknown Admin'})`;
      } else if (developerAdminFilterId && selectedAdmin) {
        return `${selectedAdmin.name} & Team`;
      }
    } else if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      const selectedAdminEmployee = users?.find(user => user.id === adminEmployeeFilterId);
      if (selectedAdminEmployee) {
        return selectedAdminEmployee.name;
      }
    }
    return null;
  };

  const selectedFilterName = getFilterDisplayName();

  const getEntityNameById = (type: 'lead' | 'customer', id?: string | number): string => {
    if (!id) return 'Unknown';
    
    if (type === 'lead') {
      const lead = leads.find(l => String(l.id) === String(id));
      return lead?.name || 'Unknown Lead';
    } else {
      const customer = customers.find(c => String(c.id) === String(id));
      return customer?.name || 'Unknown Customer';
    }
  };
  
  // Helper function to get phone number and name for the CallDialog
  const getEntityDetails = (followUp: ExtendedFollowUp | null): { phoneNumber: string; name: string } => {
    if (!followUp) return { phoneNumber: '', name: 'Unknown' };
    const { entityType, entityId, leadName, customerName } = followUp;

    let phoneNumber = '';
    // Name is already available directly from ExtendedFollowUp (leadName or customerName)
    // Fallback to a generic "Unknown" if both are missing, though one should ideally exist.
    const name = leadName || customerName || 'Contact'; 

    if (entityType === 'lead' && entityId) {
      const lead = leads.find(l => String(l.id) === String(entityId));
      phoneNumber = lead?.mobile || '';
    } else if (entityType === 'customer' && entityId) {
      const customer = customers.find(c => String(c.id) === String(entityId));
      phoneNumber = customer?.mobile || '';
    }
    return { phoneNumber, name };
  };

  const handleOpenMarkAsDoneDialog = (followUp: ExtendedFollowUp) => {
    setSelectedFollowUp(followUp);
    setIsMarkAsDoneDialogOpen(true);
  };
  
  const handleMarkAsDone = async () => {
    if (!selectedFollowUp) return;

    const { id: followUpId, entityType, entityId } = selectedFollowUp;

    if (!entityType || !entityId) {
        console.error("Follow-up item is missing entityType or entityId", selectedFollowUp);
        toast({
            title: "Error",
            description: "Could not mark follow-up as done. Missing entity information.",
            variant: "destructive"
        });
        setIsMarkAsDoneDialogOpen(false);
        return;
    }

    try {
      await markFollowUpAsDone(followUpId, entityType, entityId);
      toast({
        title: "Follow-up completed",
        description: "The follow-up has been marked as done and removed from the list."
      });
    } catch (error) {
      console.error("Failed to mark follow-up as done:", error);
      toast({
        title: "Error",
        description: `Failed to mark follow-up as done: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
    
    setIsMarkAsDoneDialogOpen(false);
    setSelectedFollowUp(null);
  };
  
  const handleOpenRescheduleDialog = (followUp: ExtendedFollowUp) => {
    setSelectedFollowUp(followUp);
    setIsRescheduleDialogOpen(true);
  };
  
  const handleReschedule = async (followUp: BasicFollowUp, newDate: Date, notes: string) => {
    if (!followUp) return;

    try {
      console.log('Rescheduling follow-up:', { followUpId: followUp.id, newDate, notes });

      // Call the API to update the follow-up
      const updatedFollowUp = await followUpService.updateFollowUp(followUp.id, {
        nextCallDate: newDate.toISOString(),
        notes: notes
      });

      console.log('Follow-up updated successfully:', updatedFollowUp);

      // Update the local state based on the follow-up type
      if (followUp.leadId) {
        // Find and update the lead
        const lead = leads.find(l => String(l.id) === String(followUp.leadId));
        if (lead) {
          const updatedFollowUps = (lead.followUps || []).map(fu =>
            fu.id === followUp.id
              ? { ...fu, nextCallDate: newDate, notes: notes }
              : fu
          );
          updateLead({ ...lead, followUps: updatedFollowUps });
        }
      } else if (followUp.customerId) {
        // Find and update the customer
        const customer = customers.find(c => String(c.id) === String(followUp.customerId));
        if (customer) {
          const updatedFollowUps = (customer.followUps || []).map(fu =>
            fu.id === followUp.id
              ? { ...fu, nextCallDate: newDate, notes: notes }
              : fu
          );
          updateCustomer({ ...customer, followUps: updatedFollowUps });
        }
      }

      toast({
        title: "Follow-up rescheduled",
        description: `Next call set to ${format(newDate, 'PP')}.`
      });
    } catch (error) {
      console.error('Failed to reschedule follow-up:', error);
      toast({
        title: "Error",
        description: `Failed to reschedule follow-up: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }

    setIsRescheduleDialogOpen(false);
  };
  
  const handleMakeCall = (followUp: ExtendedFollowUp) => {
    if (!followUp.entityId || !followUp.entityType) {
      toast({
        title: "Error",
        description: "Cannot initiate call: missing entity information.",
        variant: "destructive",
      });
      return;
    }
    setSelectedFollowUp(followUp);
    setIsCallDialogOpen(true);
  };
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayFollowUps = followUpItems.filter(item => {
    const followupDate = new Date(item.nextCallDate);
    followupDate.setHours(0, 0, 0, 0);
    return followupDate.getTime() === today.getTime();
  });
  
  const upcomingFollowUps = followUpItems.filter(item => {
    const followupDate = new Date(item.nextCallDate);
    followupDate.setHours(0, 0, 0, 0);
    return followupDate.getTime() > today.getTime();
  });
  
  const overdueFollowUps = followUpItems.filter(item => {
    const followupDate = new Date(item.nextCallDate);
    followupDate.setHours(0, 0, 0, 0);
    return followupDate.getTime() < today.getTime();
  });

  // Pagination logic
  const getPaginatedItems = (items: ExtendedFollowUp[], page: number) => {
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return items.slice(startIndex, endIndex);
  };

  const todayPaginated = getPaginatedItems(todayFollowUps, todayPage);
  const overduePaginated = getPaginatedItems(overdueFollowUps, overduePage);
  const upcomingPaginated = getPaginatedItems(upcomingFollowUps, upcomingPage);

  const FollowUpTable = ({ items, emptyMessage }: { items: ExtendedFollowUp[], emptyMessage: string }) => (
    <>
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">{emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(item => {
                const contactName = item.entityType === 'lead' ? item.leadName : item.customerName;
                const entityType = item.entityType;
                const nextCallDate = typeof item.nextCallDate === 'string' ? new Date(item.nextCallDate) : item.nextCallDate;
                
                return (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      {!isNaN(nextCallDate.getTime()) ? format(nextCallDate, 'MMM d, yyyy') : 'Invalid Date'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <UserCircle className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{contactName || 'N/A'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={entityType === 'lead' ? 'secondary' : 'default'} className="capitalize">
                        {entityType || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[300px]">
                      <p className="truncate text-sm text-muted-foreground">
                        {item.notes || 'No notes'}
                      </p>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => handleOpenMarkAsDoneDialog(item)}>
                            <Check className="mr-2 h-4 w-4" />
                            <span>Mark as done</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleOpenRescheduleDialog(item)}>
                            <Clock className="mr-2 h-4 w-4" />
                            <span>Reschedule</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMakeCall(item)}>
                            <Phone className="mr-2 h-4 w-4" />
                            <span>Call</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Follow-ups
              </h1>
              <p className="text-muted-foreground">
                Manage your pending follow-ups and stay on top of your commitments
                {selectedFilterName && (
                  <span className="ml-2 text-sm">
                    • Filtered by {selectedFilterName}
                  </span>
                )}
              </p>
            </div>
            {currentUser?.role === 'developer' && selectedFilterName && (
              <Card className="px-4 py-2">
                <div className="text-right">
                  <p className="text-sm font-medium text-primary">
                    Viewing: {selectedFilterName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {followUpItems.length} follow-ups found
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Due Today</CardTitle>
              <AlertCircle className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{todayFollowUps.length}</div>
              <p className="text-xs text-muted-foreground">
                Requires immediate attention
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <CalendarX className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{overdueFollowUps.length}</div>
              <p className="text-xs text-muted-foreground">
                Past due date
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{upcomingFollowUps.length}</div>
              <p className="text-xs text-muted-foreground">
                Scheduled for later
              </p>
            </CardContent>
          </Card>
        </div>
        
        <Tabs defaultValue="today" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="today" className="relative">
              Due Today
              {todayFollowUps.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {todayFollowUps.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="overdue" className="relative">
              Overdue
              {overdueFollowUps.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {overdueFollowUps.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="relative">
              Upcoming
              {upcomingFollowUps.length > 0 && (
                <Badge variant="outline" className="ml-2">
                  {upcomingFollowUps.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="today" className="space-y-4">
            <FollowUpTable 
              items={todayPaginated} 
              emptyMessage="No follow-ups due today. Great job staying on top of things!" 
            />
            <EnhancedPagination
              currentPage={todayPage}
              totalPages={Math.ceil(todayFollowUps.length / ITEMS_PER_PAGE)}
              onPageChange={setTodayPage}
              totalItems={todayFollowUps.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
          
          <TabsContent value="overdue" className="space-y-4">
            <FollowUpTable 
              items={overduePaginated} 
              emptyMessage="No overdue follow-ups. You're all caught up!" 
            />
            <EnhancedPagination
              currentPage={overduePage}
              totalPages={Math.ceil(overdueFollowUps.length / ITEMS_PER_PAGE)}
              onPageChange={setOverduePage}
              totalItems={overdueFollowUps.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
          
          <TabsContent value="upcoming" className="space-y-4">
            <FollowUpTable 
              items={upcomingPaginated} 
              emptyMessage="No upcoming follow-ups scheduled." 
            />
            <EnhancedPagination
              currentPage={upcomingPage}
              totalPages={Math.ceil(upcomingFollowUps.length / ITEMS_PER_PAGE)}
              onPageChange={setUpcomingPage}
              totalItems={upcomingFollowUps.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
        </Tabs>
      </div>
      
      <AlertDialog open={isMarkAsDoneDialogOpen} onOpenChange={setIsMarkAsDoneDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark Follow-up as Complete</AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the follow-up as completed and remove it from your active list. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMarkAsDone} className="bg-green-600 hover:bg-green-700">
              Mark as Done
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {isRescheduleDialogOpen && selectedFollowUp && (
        <FollowUpRescheduleDialog
          isOpen={isRescheduleDialogOpen}
          onClose={() => setIsRescheduleDialogOpen(false)}
          followUp={selectedFollowUp}
          onReschedule={handleReschedule}
        />
      )}

      {/* Call Dialog */}
      {selectedFollowUp && isCallDialogOpen && selectedFollowUp.entityId && selectedFollowUp.entityType && (
        <CallDialog
          isOpen={isCallDialogOpen}
          onClose={() => {
            setIsCallDialogOpen(false);
            setSelectedFollowUp(null); 
          }}
          entityId={selectedFollowUp.entityId}
          entityType={selectedFollowUp.entityType}
          phoneNumber={getEntityDetails(selectedFollowUp).phoneNumber}
          name={getEntityDetails(selectedFollowUp).name}
        />
      )}
    </Layout>
  );
}
