import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCRM } from '@/context/hooks';
import { api } from '@/services/api';
import { customerHasPaidServices } from '@/lib/serviceTypes';

interface DashboardStats {
  totalLeads: number;
  totalCustomers: number;
  totalReviews: number;
  conversionRate: number;
}

interface DeveloperDashboardMetricsProps {
  selectedAdminId?: string | null;
  selectedEmployeeId?: string | null;
}

export function DeveloperDashboardMetrics({ selectedAdminId, selectedEmployeeId }: DeveloperDashboardMetricsProps) {
  const [stats, setStats] = useState<DashboardStats>({
    totalLeads: 0,
    totalCustomers: 0,
    totalReviews: 0,
    conversionRate: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { leads, customers, isLoadingLeads, isLoadingCustomers, users, currentUser, adminEmployeeFilterId } = useCRM();

  // Calculate metrics from filtered data
  const calculateMetrics = (leadsData: any[], customersData: any[]): DashboardStats => {
    const totalLeads = leadsData.length;
    const totalCustomers = customersData.length;
    // Count customers with nextReview dates (same as Reviews page)
    const totalReviews = customersData.filter(customer => customer.nextReview).length;
    
    // Calculate conversion rate
    const conversionRate = totalLeads > 0 
      ? Math.round((totalCustomers / totalLeads) * 100) 
      : 0;
    
    return {
      totalLeads,
      totalCustomers,
      totalReviews,
      conversionRate
    };
  };

  useEffect(() => {
    const fetchAndCalculateStats = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Handle developer filtering
        if (currentUser?.role === 'developer' && selectedAdminId) {
          // Fetch data for specific admin/employee
          console.log('Fetching data for admin:', selectedAdminId, 'employee:', selectedEmployeeId);

          let filteredLeads = leads;
          let filteredCustomers = customers;

          if (selectedEmployeeId) {
            // If specific employee is selected, filter by employee only
            filteredLeads = leads.filter(lead =>
              lead.createdBy === selectedEmployeeId || lead.assignedTo === selectedEmployeeId
            );
            filteredCustomers = customers.filter(customer =>
              customer.createdBy === selectedEmployeeId || customer.assignedTo === selectedEmployeeId
            );
          } else {
            // If only admin is selected, filter by admin + subordinates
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
                user.createdByAdminId === selectedAdminId
              )
              .map(user => user.id);

            const relevantUserIds = [selectedAdminId, ...subordinateIds];

            filteredLeads = leads.filter(lead =>
              relevantUserIds.includes(lead.createdBy || '') || relevantUserIds.includes(lead.assignedTo || '')
            );
            filteredCustomers = customers.filter(customer =>
              relevantUserIds.includes(customer.createdBy || '') || relevantUserIds.includes(customer.assignedTo || '')
            );
          }

          const metrics = calculateMetrics(filteredLeads, filteredCustomers);
          setStats(metrics);
        }
        // Handle admin filtering
        else if (currentUser?.role === 'admin' && (adminEmployeeFilterId || selectedEmployeeId)) {
          const employeeId = adminEmployeeFilterId || selectedEmployeeId;
          console.log('Fetching data for admin employee:', employeeId);

          const filteredLeads = leads.filter(lead =>
            lead.createdBy === employeeId || lead.assignedTo === employeeId
          );
          const filteredCustomers = customers.filter(customer =>
            customer.createdBy === employeeId || customer.assignedTo === employeeId
          );

          const metrics = calculateMetrics(filteredLeads, filteredCustomers);
          setStats(metrics);
        }
        else {
          // Use all data from context (no filter applied)
          if (!isLoadingLeads && !isLoadingCustomers) {
            const metrics = calculateMetrics(leads, customers);
            setStats(metrics);
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load dashboard stats');
        
        // Fallback to context data
        if (!isLoadingLeads && !isLoadingCustomers) {
          const metrics = calculateMetrics(leads, customers);
          setStats(metrics);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchAndCalculateStats();
  }, [selectedAdminId, selectedEmployeeId, adminEmployeeFilterId, currentUser?.role, leads, customers, users, isLoadingLeads, isLoadingCustomers]);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Loading...</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">-</div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-red-600">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-red-600">{error}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Get the selected admin/employee names
  const selectedAdmin = users?.find(user => user.id === selectedAdminId);
  const selectedEmployee = users?.find(user => user.id === selectedEmployeeId);
  const selectedAdminEmployee = users?.find(user => user.id === adminEmployeeFilterId);

  const getDisplayName = () => {
    if (currentUser?.role === 'developer') {
      if (selectedEmployeeId && selectedEmployee) {
        return `${selectedEmployee.name} (${selectedAdmin?.name || 'Unknown Admin'})`;
      } else if (selectedAdminId && selectedAdmin) {
        return `${selectedAdmin.name} & Team`;
      } else {
        return 'All Data';
      }
    } else if (currentUser?.role === 'admin') {
      const employeeId = adminEmployeeFilterId || selectedEmployeeId;
      const employee = selectedAdminEmployee || selectedEmployee;
      if (employeeId && employee) {
        return `${employee.name}`;
      } else {
        return 'All Team Data';
      }
    } else {
      return 'Dashboard Metrics';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">
          Dashboard Metrics - {getDisplayName()}
        </h3>
        {(selectedAdminId || selectedEmployeeId || adminEmployeeFilterId) && (
          <span className="text-sm text-muted-foreground">
            {currentUser?.role === 'developer' && selectedEmployeeId ? 'Showing data for selected employee' :
             currentUser?.role === 'developer' && selectedAdminId ? 'Showing data for selected admin and team' :
             currentUser?.role === 'admin' && (adminEmployeeFilterId || selectedEmployeeId) ? 'Showing data for selected employee' :
             'Filtered data'}
          </span>
        )}
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLeads}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReviews}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.conversionRate}%</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
