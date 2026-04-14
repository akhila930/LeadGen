
import { useState, useEffect } from 'react';
import { format, addMonths, parse } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { toast } from '@/components/ui/use-toast';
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
import { MoreHorizontal, Mail, Calendar, PhoneCall, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';
import { useCRM } from '@/context/hooks';
import { Customer } from '@/types';
import { RenewalManagementDialog } from '@/components/customers/RenewalManagementDialog';
import { SendEmailDialog } from '@/components/email/SendEmailDialog';
import { EnhancedPagination } from '@/components/ui/enhanced-pagination';
import { customerHasPaidServices } from '@/lib/serviceTypes';

const ITEMS_PER_PAGE = 10;

export default function Renewals() {
  const { customers, currentUser, users, developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId, hasServiceTypeAccess } = useCRM();
  const navigate = useNavigate();

  // Check access to training service type
  useEffect(() => {
    if (currentUser && !hasServiceTypeAccess('training')) {
      // No access to training - redirect to dashboard
      navigate('/dashboard');
      toast({
        title: "Access Denied",
        description: "Renewals management is only available for users with access to Training services.",
        variant: "destructive"
      });
    }
  }, [currentUser, hasServiceTypeAccess, navigate]);

  // If no access to training, don't render anything while redirecting
  if (!currentUser || !hasServiceTypeAccess('training')) {
    return null;
  }

  const [filter, setFilter] = useState<'all' | 'upcoming' | 'overdue'>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isRenewalDialogOpen, setIsRenewalDialogOpen] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  
  // Pagination state for each tab
  const [allPage, setAllPage] = useState(1);
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [overduePage, setOverduePage] = useState(1);
  
  // Filter customers based on user role and admin/employee filter
  const getFilteredCustomers = () => {
    let filteredCustomers = customers;

    if (currentUser?.role === 'employee') {
      // Employees see only their own customers with service type filtering
      filteredCustomers = customers.filter(customer =>
        (customer.createdBy === currentUser.id || customer.assignedTo === currentUser.id) &&
        (customer.serviceTypes || []).some(type => hasServiceTypeAccess(type))
      );
    } else if (currentUser?.role === 'developer' && developerAdminFilterId) {
      // Developer viewing specific admin's data - filter by admin/employee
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

      filteredCustomers = customers.filter(customer =>
        relevantUserIds.includes(customer.createdBy || '') || relevantUserIds.includes(customer.assignedTo || '')
      );
    } else if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      // Admin viewing specific employee's data
      filteredCustomers = customers.filter(customer =>
        customer.createdBy === adminEmployeeFilterId || customer.assignedTo === adminEmployeeFilterId
      );
    }

    // Get only customers that have paid services and a renewal date
    return filteredCustomers.filter(c =>
      c.nextRenewal !== undefined &&
      customerHasPaidServices(c.serviceTypes || [])
    );
  };

  const customersWithRenewal = getFilteredCustomers();
  
  // Helper to determine if a renewal is upcoming (within 30 days) or overdue
  const getRenewalStatus = (customer: Customer) => {
    if (!customer.nextRenewal) return 'unknown';
    
    const now = new Date();
    const renewalDate = new Date(customer.nextRenewal);
    const daysUntilRenewal = Math.floor((renewalDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilRenewal < 0) {
      return 'overdue';
    } else if (daysUntilRenewal <= 30) {
      return 'upcoming';
    } else {
      return 'active';
    }
  };
  
  // Filter customers based on renewal status
  const filteredCustomers = customersWithRenewal.filter(customer => {
    if (filter === 'all') return true;
    const status = getRenewalStatus(customer);
    return status === filter;
  });
  
  // Sort customers by next renewal date, earliest first
  filteredCustomers.sort((a, b) => {
    if (!a.nextRenewal) return 1;
    if (!b.nextRenewal) return -1;
    return new Date(a.nextRenewal).getTime() - new Date(b.nextRenewal).getTime();
  });
  
  // Only show customers assigned to current executive if user is an executive
  const visibleCustomers = currentUser?.role === 'executive' 
    ? filteredCustomers.filter(c => c.assignedTo === currentUser.id)
    : filteredCustomers;

  // Filter customers by category
  const upcomingCustomers = visibleCustomers.filter(c => getRenewalStatus(c) === 'upcoming');
  const overdueCustomers = visibleCustomers.filter(c => getRenewalStatus(c) === 'overdue');
  const activeCustomers = visibleCustomers.filter(c => getRenewalStatus(c) === 'active');
  
  // Get user name by ID
  const getUserNameById = (userId: string): string => {
    const user = users.find(user => user.id === userId);
    return user ? `${user.name} (${user.position})` : "Unassigned";
  };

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
  
  // Handle opening renewal management dialog
  const handleManageRenewal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsRenewalDialogOpen(true);
  };
  
  // Handle opening email dialog
  const handleSendEmail = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEmailDialogOpen(true);
  };
  
  // Handle mock phone call
  const handleMakeCall = (customer: Customer) => {
    // In a real app, this would initiate a call
    // For now, we'll just show a toast message
    console.log(`Calling ${customer.name}...`);
  };

  // Pagination logic
  const getPaginatedItems = (items: Customer[], page: number) => {
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return items.slice(startIndex, endIndex);
  };

  const allPaginated = getPaginatedItems(visibleCustomers, allPage);
  const upcomingPaginated = getPaginatedItems(upcomingCustomers, upcomingPage);
  const overduePaginated = getPaginatedItems(overdueCustomers, overduePage);

  // Calculate total revenue from renewals
  const totalUpcomingRevenue = upcomingCustomers.reduce((sum, customer) => {
    const lastRenewal = customer.renewalHistory && customer.renewalHistory.length > 0 
      ? customer.renewalHistory[customer.renewalHistory.length - 1] 
      : null;
    return sum + (lastRenewal?.amount || 0);
  }, 0);

  const totalOverdueRevenue = overdueCustomers.reduce((sum, customer) => {
    const lastRenewal = customer.renewalHistory && customer.renewalHistory.length > 0 
      ? customer.renewalHistory[customer.renewalHistory.length - 1] 
      : null;
    return sum + (lastRenewal?.amount || 0);
  }, 0);

  const RenewalTable = ({ items, emptyMessage }: { items: Customer[], emptyMessage: string }) => (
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
                <TableHead>Customer</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Renewal Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Renewal</TableHead>
                <TableHead>Amount</TableHead>
                {currentUser?.role === 'manager' && (
                  <TableHead>Assigned To</TableHead>
                )}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(customer => {
                const renewalStatus = getRenewalStatus(customer);
                const lastRenewal = customer.renewalHistory && customer.renewalHistory.length > 0 
                  ? customer.renewalHistory[customer.renewalHistory.length - 1] 
                  : null;
                
                return (
                  <TableRow key={customer.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell className="capitalize">{customer.serviceTypes}</TableCell>
                    <TableCell>
                      {customer.nextRenewal && format(new Date(customer.nextRenewal), 'dd-MM-yyyy')}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          renewalStatus === 'overdue' ? 'destructive' : 
                          renewalStatus === 'upcoming' ? 'outline' : 
                          'secondary'
                        }
                        className={
                          renewalStatus === 'overdue' ? '' : 
                          renewalStatus === 'upcoming' ? 'border-warning text-warning-dark' : 
                          'bg-success-light text-success-dark'
                        }
                      >
                        {renewalStatus === 'overdue' 
                          ? 'Overdue' 
                          : renewalStatus === 'upcoming' 
                          ? 'Upcoming' 
                          : 'Active'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {lastRenewal && format(new Date(lastRenewal.date), 'dd-MM-yyyy')}
                    </TableCell>
                    <TableCell>
                      {lastRenewal && `₹${lastRenewal.amount.toLocaleString('en-IN')}`}
                    </TableCell>
                    {currentUser?.role === 'manager' && (
                      <TableCell>{getUserNameById(customer.assignedTo)}</TableCell>
                    )}
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => handleManageRenewal(customer)}>
                            <Calendar className="mr-2 h-4 w-4" />
                            <span>Manage renewal</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMakeCall(customer)}>
                            <PhoneCall className="mr-2 h-4 w-4" />
                            <span>Call customer</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleSendEmail(customer)}>
                            <Mail className="mr-2 h-4 w-4" />
                            <span>Send email</span>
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
                Renewals
              </h1>
              <p className="text-muted-foreground">
                Track and manage customer renewals for paid services (Training) to ensure timely service continuation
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
                    {customersWithRenewal.length} customers with renewals
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Renewals</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{visibleCustomers.length}</div>
              <p className="text-xs text-muted-foreground">
                Customers with renewals
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
              <Calendar className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{upcomingCustomers.length}</div>
              <p className="text-xs text-muted-foreground">
                ₹{totalUpcomingRevenue.toLocaleString('en-IN')} potential revenue
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{overdueCustomers.length}</div>
              <p className="text-xs text-muted-foreground">
                ₹{totalOverdueRevenue.toLocaleString('en-IN')} at risk
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{activeCustomers.length}</div>
              <p className="text-xs text-muted-foreground">
                Future renewals
              </p>
            </CardContent>
          </Card>
        </div>
        
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all" className="relative">
              All Renewals
              {visibleCustomers.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {visibleCustomers.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="relative">
              Upcoming
              {upcomingCustomers.length > 0 && (
                <Badge variant="outline" className="ml-2 border-warning text-warning-dark">
                  {upcomingCustomers.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="overdue" className="relative">
              Overdue
              {overdueCustomers.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {overdueCustomers.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="space-y-4">
            <RenewalTable
              items={allPaginated}
              emptyMessage="No renewals found for paid services (Training)."
            />
            <EnhancedPagination
              currentPage={allPage}
              totalPages={Math.ceil(visibleCustomers.length / ITEMS_PER_PAGE)}
              onPageChange={setAllPage}
              totalItems={visibleCustomers.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
          
          <TabsContent value="upcoming" className="space-y-4">
            <RenewalTable 
              items={upcomingPaginated} 
              emptyMessage="No upcoming renewals in the next 30 days." 
            />
            <EnhancedPagination
              currentPage={upcomingPage}
              totalPages={Math.ceil(upcomingCustomers.length / ITEMS_PER_PAGE)}
              onPageChange={setUpcomingPage}
              totalItems={upcomingCustomers.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
          
          <TabsContent value="overdue" className="space-y-4">
            <RenewalTable 
              items={overduePaginated} 
              emptyMessage="No overdue renewals. Great job staying on top of things!" 
            />
            <EnhancedPagination
              currentPage={overduePage}
              totalPages={Math.ceil(overdueCustomers.length / ITEMS_PER_PAGE)}
              onPageChange={setOverduePage}
              totalItems={overdueCustomers.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Renewal Management Dialog */}
      {selectedCustomer && (
        <RenewalManagementDialog
          isOpen={isRenewalDialogOpen}
          onClose={() => setIsRenewalDialogOpen(false)}
          customer={selectedCustomer}
        />
      )}
      
      {/* Email Dialog */}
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
    </Layout>
  );
}
