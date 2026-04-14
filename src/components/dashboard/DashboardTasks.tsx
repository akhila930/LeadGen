import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useCRM } from '@/context/hooks';
import { Calendar, User, Phone } from 'lucide-react';

interface DashboardTasksProps {
  selectedAdminId?: string | null;
  selectedEmployeeId?: string | null;
}

export function DashboardTasks({ selectedAdminId, selectedEmployeeId }: DashboardTasksProps) {
  const { getPendingFollowUps, currentUser, leads, customers, users, adminEmployeeFilterId } = useCRM();

  // Custom function to filter follow-ups by admin/employee
  const getFilteredFollowUps = () => {
    if (currentUser?.role === 'employee') {
      // Employees see only their own follow-ups
      return getPendingFollowUps(currentUser.id);
    } else if (currentUser?.role === 'developer' && selectedAdminId) {
      // Developer viewing specific admin's data - filter by admin/employee
      // We need to filter leads/customers by admin/employee and then get their follow-ups
      const filteredFollowUps: any[] = [];

      let relevantUserIds: string[];

      if (selectedEmployeeId) {
        // If specific employee is selected, show only that employee's data
        relevantUserIds = [selectedEmployeeId];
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
            user.createdByAdminId === selectedAdminId
          )
          .map(user => user.id);
        relevantUserIds = [selectedAdminId, ...subordinateIds];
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
      console.log('DashboardTasks: Filtering for admin:', selectedAdminId, 'employee:', selectedEmployeeId);
      console.log('DashboardTasks: Relevant user IDs:', relevantUserIds);
      console.log('DashboardTasks: Filtered leads found:', filteredLeads.length);
      console.log('DashboardTasks: Filtered customers found:', filteredCustomers.length);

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
    } else if (currentUser?.role === 'admin' && (selectedEmployeeId || adminEmployeeFilterId)) {
      // Admin viewing specific employee's data
      const employeeId = selectedEmployeeId || adminEmployeeFilterId;
      const filteredFollowUps: any[] = [];

      // Filter leads by employee (created_by or assigned_to)
      const filteredLeads = leads.filter(lead =>
        lead.createdBy === employeeId || lead.assignedTo === employeeId
      );

      // Filter customers by employee (created_by or assigned_to)
      const filteredCustomers = customers.filter(customer =>
        customer.createdBy === employeeId || customer.assignedTo === employeeId
      );

      console.log('DashboardTasks: Admin filtering for employee:', employeeId);
      console.log('DashboardTasks: Admin filtered leads found:', filteredLeads.length);
      console.log('DashboardTasks: Admin filtered customers found:', filteredCustomers.length);

      // Get follow-ups from admin employee's leads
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

      // Get follow-ups from admin employee's customers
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
    } else {
      // Admin or developer viewing all data
      return getPendingFollowUps();
    }
  };

  const followUpItems = getFilteredFollowUps();

  console.log('DashboardTasks: Current user role:', currentUser?.role);
  console.log('DashboardTasks: Selected admin ID:', selectedAdminId, 'Selected employee ID:', selectedEmployeeId);
  console.log('DashboardTasks: Admin employee filter ID:', adminEmployeeFilterId);
  console.log('DashboardTasks: Follow-up items count:', followUpItems.length);

  // Filter and sort follow-ups to show upcoming ones (including today and future)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredFollowUps = followUpItems.filter(item => {
    const followupDate = new Date(item.nextCallDate);
    followupDate.setHours(0, 0, 0, 0);
    // Show today's and future follow-ups
    return followupDate.getTime() >= today.getTime();
  });

  // Sort by the date within the nested followUp object
  filteredFollowUps.sort((a, b) => {
    const dateA = typeof a.nextCallDate === 'string' ? new Date(a.nextCallDate) : a.nextCallDate;
    const dateB = typeof b.nextCallDate === 'string' ? new Date(b.nextCallDate) : b.nextCallDate;
    if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) return 0;
    return dateA.getTime() - dateB.getTime();
  });

  const upcomingFollowUps = filteredFollowUps.slice(0, 5);
  
  // Helper function to get date badge variant
  const getDateBadgeVariant = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const followupDate = new Date(date);
    followupDate.setHours(0, 0, 0, 0);

    if (followupDate.getTime() === today.getTime()) {
      return 'default'; // Today
    } else if (followupDate.getTime() < today.getTime()) {
      return 'destructive'; // Overdue
    } else {
      return 'secondary'; // Future
    }
  };

  // Helper function to get date label
  const getDateLabel = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const followupDate = new Date(date);
    followupDate.setHours(0, 0, 0, 0);

    if (followupDate.getTime() === today.getTime()) {
      return 'Today';
    } else {
      return format(followupDate, 'MMM d');
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Upcoming Follow-ups</CardTitle>
          {upcomingFollowUps.length > 0 && (
            <Badge variant="outline" className="text-xs">
              {upcomingFollowUps.length} of {filteredFollowUps.length}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcomingFollowUps.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground text-sm">
              No upcoming follow-ups
            </p>
            <p className="text-muted-foreground/70 text-xs mt-1">
              All caught up!
            </p>
          </div>
        ) : (
          upcomingFollowUps.map((item) => {
            const nextCallDate = typeof item.nextCallDate === 'string' ? new Date(item.nextCallDate) : item.nextCallDate;
            const contactName = item.leadName || item.customerName || 'Unknown Contact';
            const entityType = item.entityType;

            return (
              <div
                key={item.id}
                className="group flex items-start space-x-3 p-3 rounded-lg border border-border/50 hover:border-border hover:bg-muted/30 transition-all duration-200"
              >
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    {entityType === 'lead' ? (
                      <User className="h-4 w-4 text-primary" />
                    ) : (
                      <Phone className="h-4 w-4 text-primary" />
                    )}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-medium text-foreground truncate">
                      {contactName}
                    </h4>
                    <Badge
                      variant={getDateBadgeVariant(nextCallDate)}
                      className="text-xs font-medium ml-2 flex-shrink-0"
                    >
                      {!isNaN(nextCallDate.getTime()) ? getDateLabel(nextCallDate) : 'Invalid'}
                    </Badge>
                  </div>

                  <div className="flex items-center text-xs text-muted-foreground mb-1">
                    <span className="capitalize">{entityType}</span>
                    <span className="mx-1">•</span>
                    <Calendar className="h-3 w-3 mr-1" />
                    <span>
                      {!isNaN(nextCallDate.getTime()) ? format(nextCallDate, 'MMM d, yyyy') : 'Invalid Date'}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}

        {filteredFollowUps.length > 5 && (
          <div className="pt-2 border-t border-border/50">
            <p className="text-xs text-center text-muted-foreground">
              {filteredFollowUps.length - 5} more follow-ups available
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
