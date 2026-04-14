import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCRM } from '@/context/hooks';
import { useMemo } from 'react';
import { Users, UserCheck, Clock, TrendingUp, CheckCircle, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { customerHasPaidServices } from '@/lib/serviceTypes';

export function EmployeeDashboard() {
  const {
    leads,
    customers,
    currentUser,
    getLeadsByAssignee,
    getCustomersByAssignee,
    getPendingFollowUps,
    hasServiceTypeAccess,
    isLoadingLeads,
    isLoadingCustomers,
    errorLoadingLeads,
    errorLoadingCustomers
  } = useCRM();

  // Get employee's assigned data - MUST be called before any early returns
  const employeeData = useMemo(() => {
    if (!currentUser) return { leads: [], customers: [], followUps: [] };

    console.log('[EmployeeDashboard] Current user:', currentUser);
    console.log('[EmployeeDashboard] All leads:', leads);
    console.log('[EmployeeDashboard] All customers:', customers);

    // Get leads assigned to this employee (created by OR assigned to)
    const assignedLeads = leads.filter(lead =>
      (lead.createdBy === currentUser.id || lead.assignedTo === currentUser.id) &&
      (lead.serviceTypes || []).some(type => hasServiceTypeAccess(type))
    );

    // Get customers assigned to this employee (created by OR assigned to)
    const assignedCustomers = customers.filter(customer => {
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

    // Get pending follow-ups for this employee
    const pendingFollowUps = getPendingFollowUps(currentUser.id);

    console.log('[EmployeeDashboard] Assigned leads:', assignedLeads);
    console.log('[EmployeeDashboard] Assigned customers:', assignedCustomers);
    console.log('[EmployeeDashboard] Pending follow-ups:', pendingFollowUps);

    return {
      leads: assignedLeads,
      customers: assignedCustomers,
      followUps: pendingFollowUps
    };
  }, [currentUser, leads, customers, getPendingFollowUps, hasServiceTypeAccess]);

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalLeads = employeeData.leads.length;
    const totalCustomers = employeeData.customers.length;
    const pendingFollowUps = employeeData.followUps.length;
    
    // Calculate conversion rate (leads converted to customers)
    const convertedLeads = employeeData.leads.filter(lead => lead.status === 'ready_to_attend' || lead.status === 'attended').length;
    const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

    // Calculate renewals due in next 30 days - only for users with Training access and customers with paid services
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
    const upcomingRenewals = hasServiceTypeAccess('training') ? employeeData.customers.filter(customer => {
      // Only count customers with paid services (training)
      if (!customerHasPaidServices(customer.serviceTypes || [])) return false;
      if (!customer.nextRenewal) return false;
      const renewalDate = new Date(customer.nextRenewal);
      return renewalDate >= now && renewalDate <= thirtyDaysFromNow;
    }).length : 0;    // Calculate active leads (not converted, lost, or closed)
    const activeLeads = employeeData.leads.filter(lead => 
      !['converted', 'lost', 'closed'].includes(lead.status || '')
    ).length;

    return {
      totalLeads,
      totalCustomers,
      pendingFollowUps,
      conversionRate,
      upcomingRenewals,
      activeLeads
    };
  }, [employeeData]);

  // Get recent activity
  const recentActivity = useMemo(() => {
    const activities = [];

    // Add recent leads
    employeeData.leads
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime())
      .slice(0, 3)
      .forEach(lead => {
        activities.push({
          type: 'lead',
          title: `New lead: ${lead.name}`,
          date: lead.createdAt,
          status: lead.status
        });
      });

    // Add recent customers
    employeeData.customers
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime())
      .slice(0, 2)
      .forEach(customer => {
        activities.push({
          type: 'customer',
          title: `New customer: ${customer.name}`,
          date: customer.createdAt,
          status: 'active'
        });
      });

    return activities
      .sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime())
      .slice(0, 5);
  }, [employeeData]);

  // Show loading state
  if (isLoadingLeads || isLoadingCustomers) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {currentUser?.name}!
          </h1>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent className="animate-pulse">
                <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Show error state
  if (errorLoadingLeads || errorLoadingCustomers) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {currentUser?.name}!
          </h1>
          <p className="text-muted-foreground text-red-600">
            There was an error loading your dashboard data. Please try refreshing the page.
          </p>
        </div>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-500" />
            <p className="text-red-600 font-medium">Failed to load dashboard data</p>
            <p className="text-sm text-muted-foreground mt-1">
              {errorLoadingLeads || errorLoadingCustomers}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if employee has no assigned data
  const hasNoData = metrics.totalLeads === 0 && metrics.totalCustomers === 0;

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {currentUser?.name}!
        </h1>
        <p className="text-muted-foreground">
          {hasNoData
            ? "You don't have any assigned leads or customers yet. Contact your admin to get started."
            : "Here's an overview of your assigned leads and customers."
          }
        </p>
      </div>

      {/* No Data State */}
      {hasNoData && (
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No Assigned Data</h3>
            <p className="text-muted-foreground mb-4">
              You don't have any leads or customers assigned to you yet.
            </p>
            <p className="text-sm text-muted-foreground">
              Contact your administrator to get leads and customers assigned to your account.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Show metrics only if there's data */}
      {!hasNoData && (
        <div className="space-y-6">

      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeLeads}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.totalLeads} total leads assigned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Customers</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCustomers}</div>
            <p className="text-xs text-muted-foreground">
              Customers under your management
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Follow-ups</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{metrics.pendingFollowUps}</div>
            <p className="text-xs text-muted-foreground">
              Require your attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{metrics.conversionRate}%</div>
            <p className="text-xs text-muted-foreground">
              Leads converted to customers
            </p>
          </CardContent>
        </Card>

        {hasServiceTypeAccess('training') && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming Renewals</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{metrics.upcomingRenewals}</div>
              <p className="text-xs text-muted-foreground">
                Due in next 30 days
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    {activity.type === 'lead' ? (
                      <Users className="h-4 w-4 text-blue-500" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-green-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {activity.date ? new Date(activity.date).toLocaleDateString() : 'Recently'}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {activity.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No recent activity</p>
              <p className="text-xs">Your recent leads and customers will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="p-3 rounded-lg border border-dashed border-muted-foreground/25 text-center">
              <Users className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">View My Leads</p>
              <p className="text-xs text-muted-foreground">Manage assigned leads</p>
            </div>
            <div className="p-3 rounded-lg border border-dashed border-muted-foreground/25 text-center">
              <UserCheck className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">View My Customers</p>
              <p className="text-xs text-muted-foreground">Manage customer relationships</p>
            </div>
            <div className="p-3 rounded-lg border border-dashed border-muted-foreground/25 text-center">
              <Clock className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">Follow-ups</p>
              <p className="text-xs text-muted-foreground">Check pending tasks</p>
            </div>
            {hasServiceTypeAccess('training') && (
              <div className="p-3 rounded-lg border border-dashed border-muted-foreground/25 text-center">
                <AlertCircle className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">Renewals</p>
                <p className="text-xs text-muted-foreground">Upcoming renewals</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
        </div>
      )}
    </div>
  );
}
