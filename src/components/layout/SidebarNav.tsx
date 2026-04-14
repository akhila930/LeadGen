import { Link, useLocation } from 'react-router-dom';
import { useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  UserCheck,
  Calendar,
  Clock,
  UserCog,
  ShieldPlus,
  Mail,
  MessageSquare,
  Briefcase,
  ClipboardCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useCRM } from '@/context/hooks';
import { Badge } from '@/components/ui/badge';
import { Role, UserPermissions, ServiceType } from '@/types';

// Define permission constants
const NAV_PERMISSIONS = {
  ANY: 'any',
  VIEW_USERS: 'viewUsers',
  CREATE_ADMIN: 'createAdmin',
  CREATE_EMPLOYEE: 'createEmployee',
} as const;

type Permission = keyof UserPermissions | 'any';

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles?: Role[];
  permission?: Permission;
  badge?: number | undefined;
  serviceTypeCheck?: ServiceType;
}

export function SidebarNav() {
  const { currentUser, getPendingFollowUps, getLeadsByAssignee, getCustomersByAssignee, hasServiceTypeAccess, leads, customers } = useCRM();
  const location = useLocation();
  console.log("[SidebarNav] Current location:", location.pathname);

  const isActive = (path: string) => location.pathname.startsWith(path);
  
  // Get counts for badges with proper service type filtering
  const pendingFollowUps = currentUser ? getPendingFollowUps(currentUser.id).length : 0;

  const leadCount = useMemo(() => {
    if (currentUser?.role !== 'employee') return 0;

    // Get leads created by or assigned to employee with service type filtering
    const employeeLeads = leads.filter(lead =>
      (lead.createdBy === currentUser.id || lead.assignedTo === currentUser.id) &&
      (lead.serviceTypes || []).some(type => hasServiceTypeAccess(type))
    );
    return employeeLeads.length;
  }, [currentUser, leads, hasServiceTypeAccess]);

  const customerCount = useMemo(() => {
    if (currentUser?.role !== 'employee') return 0;

    // Get customers created by or assigned to employee with service type filtering
    const employeeCustomers = customers.filter(customer => {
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
    return employeeCustomers.length;
  }, [currentUser, customers, hasServiceTypeAccess]);
  
  // Define common role combinations to ensure type safety
  const allRoles: Role[] = ['developer', 'admin', 'employee'];
  const adminRoles: Role[] = ['developer', 'admin'];
  const developerOnly: Role[] = ['developer'];

  // Updated Nav items with correct roles, new icons, and permission flags
  const navItems: NavItem[] = [
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      roles: allRoles,
      permission: NAV_PERMISSIONS.ANY,
    },
    {
      title: 'Leads',
      href: '/leads',
      icon: UserPlus,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
      badge: currentUser?.role === 'employee' ? leadCount : undefined,
    },
    {
      title: 'Customers',
      href: '/customers',
      icon: UserCheck,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
      badge: currentUser?.role === 'employee' ? customerCount : undefined,
    },
    {
      title: 'Email History',
      href: '/email',
      icon: Mail,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
    },
    {
      title: 'Follow-ups',
      href: '/follow-ups',
      icon: Clock,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
      badge: pendingFollowUps,
    },
    // Only show renewals tab for users with Training access
    ...(hasServiceTypeAccess('training') ? [{
      title: 'Renewals',
      href: '/renewals',
      icon: Calendar,
      roles: allRoles,
      permission: NAV_PERMISSIONS.ANY,
    }] : []),
    {
      title: 'Reviews',
      href: '/reviews',
      icon: ClipboardCheck,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
    },
    {
      title: 'Remarks',
      href: '/remarks',
      icon: MessageSquare,
      roles: ['developer', 'employee', 'admin'] as Role[],
      permission: 'any' as const,
    },
    {
      title: 'User Management',
      href: '/users',
      icon: UserCog,
      roles: adminRoles,
      permission: NAV_PERMISSIONS.VIEW_USERS,
    },
    {
      title: 'Positions',
      href: '/positions',
      icon: Briefcase,
      roles: ['developer', 'admin'] as Role[],
      permission: 'any' as const,
    },
    {
      title: 'Add Admin',
      href: '/users/add-admin',
      icon: ShieldPlus,
      roles: developerOnly,
      permission: NAV_PERMISSIONS.CREATE_ADMIN,
    },
    {
      title: 'Add Employee',
      href: '/users/add-employee',
      icon: UserPlus,
      roles: adminRoles,
      permission: NAV_PERMISSIONS.CREATE_EMPLOYEE,
    },
  ];
  
  // Filter based on current user role and permissions
  const filteredNavItems = navItems.filter(item => {
    if (!currentUser) return false;

    // Check role match
    const roleMatch = !item.roles || item.roles.includes(currentUser.role);
    if (!roleMatch) return false;

    // For developers, grant access to everything
    if (currentUser.role === 'developer') return true;

    // For other roles, check permissions
        const permissionMatch = !item.permission ||
                           item.permission === NAV_PERMISSIONS.ANY ||
                           (currentUser.permissions && currentUser.permissions[item.permission as keyof UserPermissions]);
    return permissionMatch;
  });
  
  return (
    <nav className="flex flex-col space-y-1 w-full">
      {filteredNavItems.map((item) => (
        <Link key={item.href} to={item.href}>
          <Button
            variant={isActive(item.href) ? 'secondary' : 'ghost'}
            className={cn(
              'w-full justify-start',
              isActive(item.href) ? 'font-medium' : 'font-normal'
            )}
          >
            <item.icon className="mr-2 h-4 w-4" />
            <span>{item.title}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <Badge
                variant="secondary"
                className="ml-auto bg-primary/20 text-primary"
              >
                {item.badge}
              </Badge>
            )}
          </Button>
        </Link>
      ))}
    </nav>
  );
}
