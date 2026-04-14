import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useMemo } from 'react';
import { useCRM } from '@/context/hooks';

// Define the expected data structure from the API
interface ServiceTypeDistributionData {
  serviceType: string;
  count: number;
}

// --- Add adminId prop and title prop ---
interface DashboardChartsProps {
  selectedAdminId?: string | null;
  selectedEmployeeId?: string | null;
  title?: string; // New title prop
}

export function DashboardCharts({ selectedAdminId, selectedEmployeeId, title }: DashboardChartsProps) {
  const { leads, customers, users, isLoadingLeads, isLoadingCustomers, currentUser, adminEmployeeFilterId } = useCRM();

  // Calculate service type distribution from client-side data
  const distributionData = useMemo(() => {
    if (isLoadingLeads || isLoadingCustomers) return [];

    let filteredLeads = leads;
    let filteredCustomers = customers;

    // Apply filtering based on selected admin/employee or admin employee filter
    if (selectedEmployeeId || (currentUser?.role === 'admin' && adminEmployeeFilterId)) {
      // If specific employee is selected (developer mode) or admin employee filter is active
      const employeeId = selectedEmployeeId || adminEmployeeFilterId;
      filteredLeads = leads.filter(lead =>
        lead.createdBy === employeeId || lead.assignedTo === employeeId
      );
      filteredCustomers = customers.filter(customer =>
        customer.createdBy === employeeId || customer.assignedTo === employeeId
      );
    } else if (selectedAdminId && currentUser?.role === 'developer') {
      // If admin is selected (developer mode), show admin + all subordinates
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

    // Count service types from filtered data
    const serviceTypeCounts: { [key: string]: number } = {};

    console.log('DashboardCharts: Filtering data for admin:', selectedAdminId, 'employee:', selectedEmployeeId);
    console.log('DashboardCharts: Admin employee filter:', adminEmployeeFilterId, 'Current user role:', currentUser?.role);
    console.log('DashboardCharts: Filtered leads:', filteredLeads.length, 'customers:', filteredCustomers.length);

    // Count from leads
    filteredLeads.forEach(lead => {
      console.log('DashboardCharts: Lead serviceTypes:', lead.serviceTypes, 'type:', typeof lead.serviceTypes);
      if (lead.serviceTypes) {
        if (Array.isArray(lead.serviceTypes)) {
          lead.serviceTypes.forEach(serviceType => {
            if (serviceType) {
              serviceTypeCounts[serviceType] = (serviceTypeCounts[serviceType] || 0) + 1;
            }
          });
        } else if (typeof lead.serviceTypes === 'string') {
          // Handle case where serviceTypes might be a string
          serviceTypeCounts[lead.serviceTypes] = (serviceTypeCounts[lead.serviceTypes] || 0) + 1;
        }
      }
    });

    // Count from customers
    filteredCustomers.forEach(customer => {
      console.log('DashboardCharts: Customer serviceTypes:', customer.serviceTypes, 'type:', typeof customer.serviceTypes);
      if (customer.serviceTypes) {
        if (Array.isArray(customer.serviceTypes)) {
          customer.serviceTypes.forEach(serviceType => {
            if (serviceType) {
              serviceTypeCounts[serviceType] = (serviceTypeCounts[serviceType] || 0) + 1;
            }
          });
        } else if (typeof customer.serviceTypes === 'string') {
          // Handle case where serviceTypes might be a string
          serviceTypeCounts[customer.serviceTypes] = (serviceTypeCounts[customer.serviceTypes] || 0) + 1;
        }
      }
    });

    console.log('DashboardCharts: Service type counts:', serviceTypeCounts);

    // Convert to chart data format
    return Object.entries(serviceTypeCounts)
      .map(([serviceType, count]) => ({
        serviceType,
        count,
        name: serviceType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      }))
      .sort((a, b) => b.count - a.count); // Sort by count descending
  }, [leads, customers, users, selectedAdminId, selectedEmployeeId, adminEmployeeFilterId, currentUser?.role, isLoadingLeads, isLoadingCustomers]);

  // Display loading state
  if (isLoadingLeads || isLoadingCustomers) {
    return <Card className="col-span-1"><CardHeader><CardTitle>{title || 'Service Type Distribution'}</CardTitle></CardHeader><CardContent>Loading...</CardContent></Card>;
  }

  // Render the chart with fetched data
  return (
    <Card className="col-span-1">
      <CardHeader>
        <CardTitle>{title || 'Service Type Distribution'}</CardTitle> {/* Use title prop or default */}
      </CardHeader>
      <CardContent className="h-[300px]">
        {distributionData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={distributionData} // Use fetched data
              margin={{
                top: 5,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
              <XAxis dataKey="name" /> {/* Use the formatted 'name' */}
              <YAxis />
              <Tooltip />
              <Legend />
              {/* Use 'count' from fetched data */}
              <Bar dataKey="count" fill="#8884d8" name="Total Count" /> 
              {/* Remove the second Bar for customers if data is combined */}
              {/* <Bar dataKey="customers" fill="#82ca9d" name="Customers" /> */}
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No service type data available.</p>
        )}
      </CardContent>
    </Card>
  );
}
