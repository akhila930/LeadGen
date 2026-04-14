import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCRM } from '@/context/hooks';
import { useMemo } from 'react';
import { customerHasPaidServices } from '@/lib/serviceTypes';

export function DashboardMetrics() {
  // Get leads and customers and filtering state
  const { leads, customers, currentUser, adminEmployeeFilterId } = useCRM();

  // Apply admin employee filtering if active
  const filteredData = useMemo(() => {
    let filteredLeads = leads;
    let filteredCustomers = customers;

    // Apply admin employee filter if active
    if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      console.log('DashboardMetrics: Filtering for admin employee:', adminEmployeeFilterId);

      filteredLeads = leads.filter(lead =>
        lead.createdBy === adminEmployeeFilterId || lead.assignedTo === adminEmployeeFilterId
      );

      filteredCustomers = customers.filter(customer =>
        customer.createdBy === adminEmployeeFilterId || customer.assignedTo === adminEmployeeFilterId
      );

      console.log('DashboardMetrics: Filtered leads:', filteredLeads.length, 'customers:', filteredCustomers.length);
    }

    return { filteredLeads, filteredCustomers };
  }, [leads, customers, currentUser?.role, adminEmployeeFilterId]);

  // Calculate metrics from filtered data
  const totalLeads = filteredData.filteredLeads.length;
  const totalCustomers = filteredData.filteredCustomers.length;
  
  // Reviews count for visible customers - count customers with nextReview dates (same as Reviews page)
  const reviewsCount = useMemo(() => {
    return filteredData.filteredCustomers.filter(customer => customer.nextReview).length;
  }, [filteredData.filteredCustomers]);
  
  // Conversion rate calculation remains the same
  const conversionRate = totalLeads > 0 
    ? Math.round((totalCustomers / totalLeads) * 100) 
    : 0;
    
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalLeads}</div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalCustomers}</div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{reviewsCount}</div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{conversionRate}%</div>
        </CardContent>
      </Card>
    </div>
  );
}
