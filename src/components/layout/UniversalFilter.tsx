import React, { useState, useMemo } from 'react';
import { useCRM } from '@/context/hooks';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export function UniversalFilter() {
  const {
    currentUser,
    users,
    developerAdminFilterId,
    developerEmployeeFilterId,
    setDeveloperAdminFilter,
    setDeveloperEmployeeFilter,
    adminEmployeeFilterId,
    setAdminEmployeeFilter,
    isLoadingUsers
  } = useCRM();

  const [openAdminCombobox, setOpenAdminCombobox] = useState(false);
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = useState(false);

  // Only show for developers and admins
  if (currentUser?.role !== 'developer' && currentUser?.role !== 'admin') {
    return null;
  }

  const adminUsers = useMemo(() => {
    if (!users || currentUser?.role !== 'developer') return [];
    return users.filter(user => user.role === 'admin').map(admin => ({
      value: admin.id,
      label: admin.name,
    }));
  }, [users, currentUser?.role]);

  const employeeUsers = useMemo(() => {
    if (!users) return [];

    if (currentUser?.role === 'developer') {
      // For developers, show employees under selected admin
      if (!developerAdminFilterId) return [];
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
        .map(employee => ({
          value: employee.id,
          label: employee.name,
          role: employee.role,
        }));
    } else if (currentUser?.role === 'admin') {
      // For admins, show their own employees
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
          user.createdByAdminId === currentUser.id
        )
        .map(employee => ({
          value: employee.id,
          label: employee.name,
          role: employee.role,
        }));
    }

    return [];
  }, [users, currentUser?.role, currentUser?.id, developerAdminFilterId]);

  const handleAdminSelect = (adminId: string | null) => {
    if (currentUser?.role === 'developer') {
      setDeveloperAdminFilter(adminId);
    }
    setOpenAdminCombobox(false);
  };

  const handleEmployeeSelect = (employeeId: string | null) => {
    if (currentUser?.role === 'developer') {
      setDeveloperEmployeeFilter(employeeId);
    } else if (currentUser?.role === 'admin') {
      setAdminEmployeeFilter(employeeId);
    }
    setOpenEmployeeCombobox(false);
  };

  const clearAllFilters = () => {
    if (currentUser?.role === 'developer') {
      setDeveloperAdminFilter(null);
      setDeveloperEmployeeFilter(null);
    } else if (currentUser?.role === 'admin') {
      setAdminEmployeeFilter(null);
    }
  };

  const selectedAdmin = adminUsers.find(admin => admin.value === developerAdminFilterId);
  const selectedEmployee = employeeUsers.find(employee =>
    employee.value === (currentUser?.role === 'developer' ? developerEmployeeFilterId : adminEmployeeFilterId)
  );

  return (
    <div className="flex items-center gap-2">
      <Filter className="h-4 w-4 text-muted-foreground hidden sm:block" />

      {/* Admin Filter - Only for developers */}
      {currentUser?.role === 'developer' && (
        <Popover open={openAdminCombobox} onOpenChange={setOpenAdminCombobox}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={openAdminCombobox}
              className="w-[140px] sm:w-[200px] justify-between text-sm"
              disabled={isLoadingUsers}
            >
              {selectedAdmin ? (
                <span className="truncate">{selectedAdmin.label}</span>
              ) : (
                <span className="hidden sm:inline">Select Admin...</span>
              )}
              {!selectedAdmin && <span className="sm:hidden">Admin</span>}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
        <PopoverContent className="w-[140px] sm:w-[200px] p-0">
          <Command>
            <CommandInput placeholder="Search admin..." />
            <CommandList>
              <CommandEmpty>No admin found.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  key="all-admins"
                  value="all_admins_combobox_value"
                  onSelect={() => handleAdminSelect(null)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      !developerAdminFilterId ? "opacity-100" : "opacity-0"
                    )}
                  />
                  All Admins
                </CommandItem>
                {adminUsers.map((admin) => (
                  <CommandItem
                    key={admin.value}
                    value={admin.label}
                    onSelect={() => handleAdminSelect(admin.value)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        developerAdminFilterId === admin.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {admin.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      )}

      {/* Employee Filter - Show for developers when admin selected, or for admins always */}
      {((currentUser?.role === 'developer' && developerAdminFilterId) ||
        (currentUser?.role === 'admin' && employeeUsers.length > 0)) && (
        <Popover open={openEmployeeCombobox} onOpenChange={setOpenEmployeeCombobox}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={openEmployeeCombobox}
              className="w-[140px] sm:w-[200px] justify-between text-sm"
              disabled={isLoadingUsers || employeeUsers.length === 0}
            >
              {selectedEmployee ? (
                <span className="truncate">{selectedEmployee.label}</span>
              ) : employeeUsers.length === 0 ? (
                <span className="hidden sm:inline">No Employees</span>
              ) : (
                <span className="hidden sm:inline">Select Employee...</span>
              )}
              {!selectedEmployee && employeeUsers.length > 0 && <span className="sm:hidden">Employee</span>}
              {employeeUsers.length === 0 && <span className="sm:hidden">None</span>}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[140px] sm:w-[200px] p-0">
            <Command>
              <CommandInput placeholder="Search employee..." />
              <CommandList>
                <CommandEmpty>No employee found.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    key="all-employees"
                    value="all_employees_combobox_value"
                    onSelect={() => handleEmployeeSelect(null)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        !(currentUser?.role === 'developer' ? developerEmployeeFilterId : adminEmployeeFilterId) ? "opacity-100" : "opacity-0"
                      )}
                    />
                    All Employees
                  </CommandItem>
                  {employeeUsers.map((employee) => (
                    <CommandItem
                      key={employee.value}
                      value={employee.label}
                      onSelect={() => handleEmployeeSelect(employee.value)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          (currentUser?.role === 'developer' ? developerEmployeeFilterId : adminEmployeeFilterId) === employee.value ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span>{employee.label}</span>
                        <span className="text-xs text-muted-foreground capitalize">
                          {employee.role.replace('_', ' ')}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      )}

      {/* Active Filter Indicators */}
      {(developerAdminFilterId || developerEmployeeFilterId || adminEmployeeFilterId) && (
        <div className="flex items-center gap-1">
          {selectedAdmin && currentUser?.role === 'developer' && (
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
              Admin: {selectedAdmin.label}
            </Badge>
          )}
          {selectedEmployee && (
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
              {currentUser?.role === 'admin' ? 'Employee' : 'Employee'}: {selectedEmployee.label}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="h-6 w-6 p-0"
            title="Clear filters"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
}
