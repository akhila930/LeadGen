import { useState } from 'react';
import { format, addMonths, parse } from 'date-fns';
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
import { MoreHorizontal, Mail, Calendar, PhoneCall, AlertTriangle, TrendingUp, ClipboardCheck, Eye, History, Trash2, CheckCircle } from 'lucide-react';
import { useCRM } from '@/context/hooks';
import { Customer } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { unifiedReviewService } from '@/services/unifiedReviewService';
import { UnifiedReviewDialog } from '@/components/customers/UnifiedReviewDialog';
import { SendEmailDialog } from '@/components/email/SendEmailDialog';
import { EnhancedPagination } from '@/components/ui/enhanced-pagination';

const ITEMS_PER_PAGE = 10;

export default function Reviews() {
  const { customers, currentUser, users, developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId, updateCustomer } = useCRM();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'overdue'>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isUnifiedReviewDialogOpen, setIsUnifiedReviewDialogOpen] = useState(false);
  const [reviewDialogMode, setReviewDialogMode] = useState<'schedule' | 'complete' | 'history'>('schedule');
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  
  // Pagination state for each tab
  const [allPage, setAllPage] = useState(1);
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [overduePage, setOverduePage] = useState(1);

  // Filter customers based on user role and permissions
  const getFilteredCustomers = () => {
    if (!currentUser) return [];

    let filteredCustomers = customers;

    // Apply role-based filtering
    if (currentUser.role === 'developer') {
      if (developerAdminFilterId) {
        // Filter by selected admin and their employees
        const adminEmployees = users.filter(user => 
          user.role === 'employee' && user.createdByAdminId === developerAdminFilterId
        );
        const adminEmployeeIds = adminEmployees.map(emp => emp.id);
        
        filteredCustomers = customers.filter(customer => 
          customer.createdBy === developerAdminFilterId || 
          adminEmployeeIds.includes(customer.createdBy || '')
        );
      } else if (developerEmployeeFilterId) {
        // Filter by selected employee
        filteredCustomers = customers.filter(customer => 
          customer.createdBy === developerEmployeeFilterId
        );
      }
      // If no filter selected, show all customers (developer sees everything)
    } else if (currentUser.role === 'admin') {
      // Admin sees their own customers and their employees' customers
      const adminEmployees = users.filter(user => 
        user.role === 'employee' && user.createdByAdminId === currentUser.id
      );
      const adminEmployeeIds = adminEmployees.map(emp => emp.id);
      
      if (adminEmployeeFilterId) {
        // Filter by selected employee
        filteredCustomers = customers.filter(customer => 
          customer.createdBy === adminEmployeeFilterId
        );
      } else {
        // Show admin's own customers and their employees' customers
        filteredCustomers = customers.filter(customer => 
          customer.createdBy === currentUser.id || 
          adminEmployeeIds.includes(customer.createdBy || '')
        );
      }
    } else if (currentUser.role === 'employee') {
      // Employee sees only their own customers
      filteredCustomers = customers.filter(customer => 
        customer.createdBy === currentUser.id || customer.assignedTo === currentUser.id
      );
    }

    return filteredCustomers;
  };

  const visibleCustomers = getFilteredCustomers();

  // Filter customers with reviews (those that have nextReview date set)
  const customersWithReviews = visibleCustomers.filter(customer => customer.nextReview);

  // Calculate review status
  const now = new Date();
  const upcomingCustomers = customersWithReviews.filter(customer => {
    if (!customer.nextReview) return false;
    const reviewDate = new Date(customer.nextReview);
    const daysUntilReview = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilReview <= 30 && daysUntilReview >= 0;
  });

  const overdueCustomers = customersWithReviews.filter(customer => {
    if (!customer.nextReview) return false;
    const reviewDate = new Date(customer.nextReview);
    return reviewDate < now;
  });

  // Get filter name for display
  const getSelectedFilterName = () => {
    if (currentUser?.role === 'developer') {
      if (developerAdminFilterId) {
        const admin = users.find(u => u.id === developerAdminFilterId);
        return admin ? `Admin: ${admin.name}` : 'Selected Admin';
      } else if (developerEmployeeFilterId) {
        const employee = users.find(u => u.id === developerEmployeeFilterId);
        return employee ? `Employee: ${employee.name}` : 'Selected Employee';
      }
    } else if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      const employee = users.find(u => u.id === adminEmployeeFilterId);
      return employee ? `Employee: ${employee.name}` : 'Selected Employee';
    }
    return null;
  };

  const selectedFilterName = getSelectedFilterName();

  // Pagination logic
  const getPaginatedItems = (items: Customer[], page: number) => {
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    return items.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  };

  const allPaginated = getPaginatedItems(customersWithReviews, allPage);
  const upcomingPaginated = getPaginatedItems(upcomingCustomers, upcomingPage);
  const overduePaginated = getPaginatedItems(overdueCustomers, overduePage);

  // Helper functions
  const getReviewStatus = (customer: Customer) => {
    if (!customer.nextReview) return 'No Review Set';
    
    const reviewDate = new Date(customer.nextReview);
    const daysUntilReview = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilReview < 0) {
      return 'Overdue';
    } else if (daysUntilReview <= 30) {
      return 'Upcoming';
    } else {
      return 'Scheduled';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'Overdue':
        return 'destructive';
      case 'Upcoming':
        return 'default';
      case 'Scheduled':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getUserNameById = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Unknown User';
  };

  const handleManageReview = (customer: Customer) => {
    setSelectedCustomer(customer);
    setReviewDialogMode('schedule');
    setIsUnifiedReviewDialogOpen(true);
  };

  const handleViewHistory = (customer: Customer) => {
    setSelectedCustomer(customer);
    setReviewDialogMode('history');
    setIsUnifiedReviewDialogOpen(true);
  };

  const handleCompleteReview = (customer: Customer) => {
    setSelectedCustomer(customer);
    setReviewDialogMode('complete');
    setIsUnifiedReviewDialogOpen(true);
  };

  const handleDeleteReview = async (customer: Customer) => {
    if (!customer.nextReview) return;

    if (window.confirm(`Are you sure you want to delete the review for ${customer.name}? This will remove the scheduled review date.`)) {
      try {
        // Use unified service to cancel scheduled review
        await unifiedReviewService.cancelScheduledReview(customer.id);

        // Update local context
        await updateCustomer({
          id: customer.id,
          nextReview: undefined,
          reviewRemarks: undefined,
        });

        toast({
          title: "Review deleted",
          description: "Customer review has been deleted successfully.",
        });
      } catch (error) {
        console.error('Error deleting review:', error);
        toast({
          title: "Error",
          description: "Failed to delete review. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleSendEmail = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEmailDialogOpen(true);
  };

  const ReviewTable = ({ items, emptyMessage }: { items: Customer[], emptyMessage: string }) => (
    <>
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground mb-4" />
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
                <TableHead>Review Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Review</TableHead>
                <TableHead>Remarks</TableHead>
                {currentUser?.role !== 'employee' && (
                  <TableHead>Assigned To</TableHead>
                )}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((customer) => {
                const reviewStatus = getReviewStatus(customer);
                const daysUntilReview = customer.nextReview 
                  ? Math.floor((new Date(customer.nextReview).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                  : null;

                return (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{customer.name}</div>
                        <div className="text-sm text-muted-foreground">{customer.email}</div>
                        <div className="text-sm text-muted-foreground">{customer.mobile}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {customer.serviceTypes.map((service) => (
                          <Badge key={service} variant="outline" className="text-xs">
                            {service.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer.nextReview ? (
                        <div>
                          <div className="font-medium">
                            {format(new Date(customer.nextReview), 'MMM dd, yyyy')}
                          </div>
                          {daysUntilReview !== null && (
                            <div className="text-sm text-muted-foreground">
                              {daysUntilReview < 0 
                                ? `${Math.abs(daysUntilReview)} days overdue`
                                : daysUntilReview === 0 
                                ? 'Due today'
                                : `${daysUntilReview} days remaining`
                              }
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Not set</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(reviewStatus)}>
                        {reviewStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {customer.createdAt ? format(new Date(customer.createdAt), 'MMM dd, yyyy') : 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm max-w-[200px] truncate">
                        {customer.reviewRemarks || 'No remarks'}
                      </div>
                    </TableCell>
                    {currentUser?.role !== 'employee' && (
                      <TableCell>
                        <div className="text-sm">
                          {getUserNameById(customer.assignedTo)}
                        </div>
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleManageReview(customer)}>
                            <ClipboardCheck className="mr-2 h-4 w-4" />
                            Schedule Review
                          </DropdownMenuItem>
                          {customer.nextReview && (
                            <DropdownMenuItem onClick={() => handleCompleteReview(customer)}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Complete Review
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => handleViewHistory(customer)}>
                            <History className="mr-2 h-4 w-4" />
                            View History
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleSendEmail(customer)}>
                            <Mail className="mr-2 h-4 w-4" />
                            Send Email
                          </DropdownMenuItem>
                          {customer.nextReview && (
                            <DropdownMenuItem
                              onClick={() => handleDeleteReview(customer)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Review
                            </DropdownMenuItem>
                          )}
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
                Reviews
              </h1>
              <p className="text-muted-foreground">
                Track and manage customer reviews to ensure regular check-ins and relationship maintenance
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
                    {customersWithReviews.length} customers with reviews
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
              <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{customersWithReviews.length}</div>
              <p className="text-xs text-muted-foreground">
                Customers with scheduled reviews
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
                Reviews due in next 30 days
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
                Reviews past due date
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Coverage</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {visibleCustomers.length > 0
                  ? Math.round((customersWithReviews.length / visibleCustomers.length) * 100)
                  : 0
                }%
              </div>
              <p className="text-xs text-muted-foreground">
                Customers with reviews scheduled
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Reviews Tabs */}
        <Tabs value={filter} onValueChange={(value) => setFilter(value as 'all' | 'upcoming' | 'overdue')}>
          <TabsList>
            <TabsTrigger value="all">
              All Reviews ({customersWithReviews.length})
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Upcoming ({upcomingCustomers.length})
            </TabsTrigger>
            <TabsTrigger value="overdue">
              Overdue ({overdueCustomers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <ReviewTable
              items={allPaginated}
              emptyMessage="No customer reviews scheduled. Set review dates to track customer relationships."
            />
            <EnhancedPagination
              currentPage={allPage}
              totalPages={Math.ceil(customersWithReviews.length / ITEMS_PER_PAGE)}
              onPageChange={setAllPage}
              totalItems={customersWithReviews.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-4">
            <ReviewTable
              items={upcomingPaginated}
              emptyMessage="No upcoming reviews in the next 30 days."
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
            <ReviewTable
              items={overduePaginated}
              emptyMessage="No overdue reviews. Great job staying on top of customer relationships!"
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

      {/* Unified Review Dialog */}
      {selectedCustomer && (
        <UnifiedReviewDialog
          isOpen={isUnifiedReviewDialogOpen}
          onClose={() => setIsUnifiedReviewDialogOpen(false)}
          customer={selectedCustomer}
          mode={reviewDialogMode}
        />
      )}

      {/* Email Dialog */}
      {selectedCustomer && (
        <SendEmailDialog
          isOpen={isEmailDialogOpen}
          onClose={() => setIsEmailDialogOpen(false)}
          recipient={{
            name: selectedCustomer.name,
            email: selectedCustomer.email,
            type: 'customer',
            id: selectedCustomer.id
          }}
        />
      )}
    </Layout>
  );
}
