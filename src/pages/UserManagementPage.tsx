import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { User } from '@/types';
import { useCRM } from '@/context/hooks';
import { userService } from '@/services/userService';
import { UserList } from '@/components/users/UserList'; // Assuming this component exists
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { EditUserPermissionsDialog } from '@/components/users/EditUserPermissionsDialog';
import { EnhancedDeleteUserDialog } from '@/components/users/EnhancedDeleteUserDialog';
import { Trash, Settings, RefreshCw } from 'lucide-react';

export function UserManagementPage() {
  const {
    users,
    isLoadingUsers,
    errorLoadingUsers,
    deleteUser,
    currentUser,
    updateUserPermissions,
    fetchUsers,
    developerAdminFilterId,
    developerEmployeeFilterId,
    adminEmployeeFilterId
  } = useCRM();
  const navigate = useNavigate();

  // State for permission editing dialog
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState<User | null>(null);
  
  // State for delete confirmation
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState<User | null>(null);

  // State for manual refresh
  const [isRefreshing, setIsRefreshing] = useState(false);

  // State for search functionality (for admin users)
  const [searchQuery, setSearchQuery] = useState('');

  // Permissions check for adding users
  const canAddAdmin = currentUser?.role === 'developer' || (currentUser?.permissions?.createAdmin ?? false);
  const canAddEmployee = currentUser?.role === 'developer' || currentUser?.role === 'admin' || (currentUser?.permissions?.createEmployee ?? false);
  const canAddDeveloper = currentUser?.role === 'developer'; // Only developers can create other developers
  const canEditPermissions = currentUser?.permissions?.editUserPermissions ?? false;
  const canDeleteUserPermission = currentUser?.permissions?.deleteUser ?? false;

  // Debug logging
  console.log('UserManagementPage permissions:', {
    currentUser: currentUser?.name,
    role: currentUser?.role,
    permissions: currentUser?.permissions,
    canAddDeveloper,
    canAddAdmin,
    canAddEmployee,
    canEditPermissions,
    canDeleteUserPermission,
    editUserPermissions: currentUser?.permissions?.editUserPermissions,
    deleteUser: currentUser?.permissions?.deleteUser
  });

  // Filter users based on current user's role and permissions + developer filters + search
  const filteredUsers = useMemo(() => {
    if (!currentUser) return [];

    console.log('Filtering users:', {
      currentUser: {
        id: currentUser.id,
        role: currentUser.role
      },
      allUsers: users,
      developerAdminFilterId,
      developerEmployeeFilterId,
      searchQuery
    });

    let baseFilteredUsers: User[] = [];

    if (currentUser.role === 'developer') {
      // Developer can see all users, but apply admin/employee filter if set
      if (developerEmployeeFilterId) {
        // If specific employee is selected, show only that employee
        baseFilteredUsers = users.filter(user => user.id === developerEmployeeFilterId);
      } else if (developerAdminFilterId) {
        // If admin is selected, show admin + all subordinates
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

        baseFilteredUsers = users.filter(user =>
          user.id === developerAdminFilterId || subordinateIds.includes(user.id)
        );
      } else {
        // No filter applied, show all users
        baseFilteredUsers = users;
      }
    } else if (currentUser.role === 'admin') {
      // Admin sees themselves and their employees (no universal filter, just search)
      const filtered = users.filter(user =>
        user.id === currentUser.id ||
        user.createdByAdminId === currentUser.id ||
        user.createdBy === currentUser.id
      );

      console.log('Admin filtered users:', {
        adminId: currentUser.id,
        filteredUsers: filtered
      });

      baseFilteredUsers = filtered;
    } else {
      baseFilteredUsers = users.filter(user => user.id === currentUser.id);
    }

    // Apply search filter for admin users
    if (currentUser.role === 'admin' && searchQuery.trim()) {
      baseFilteredUsers = baseFilteredUsers.filter(user =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.role.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return baseFilteredUsers;
  }, [users, currentUser, developerAdminFilterId, developerEmployeeFilterId, searchQuery]);

  // Helper to get creator name
  const getUserNameById = (userId?: string | null): string => {
    if (!userId) return "System";
    const user = users.find(u => u.id === userId);
    return user ? user.name : "Unknown User";
  };

  // Manual refresh function
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchUsers();
    } catch (error) {
      console.error('Error refreshing users:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeleteUser = async (action: 'delete_all' | 'transfer', transferToAdminId?: string) => {
    if (selectedUserForDelete && selectedUserForDelete.id) {
      try {
        console.log('Attempting to delete user:', selectedUserForDelete, { action, transferToAdminId });

        await userService.deleteUserEnhanced(
          selectedUserForDelete.id,
          action,
          transferToAdminId
        );

        console.log('User deleted successfully');
        await fetchUsers(); // Refresh the users list
        setIsDeleteDialogOpen(false);
        setSelectedUserForDelete(null);
      } catch (error) {
        console.error("Delete user error:", error);
        alert(`Failed to delete user: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } else {
      console.error('No user selected for deletion or user has no ID');
    }
  };

  // Load users when component mounts or currentUser changes
  useEffect(() => {
    const loadUsers = async () => {
      if (currentUser) {
        console.log('Fetching users for:', {
          userId: currentUser?.id,
          role: currentUser?.role
        });
        await fetchUsers();
      }
    };

    loadUsers();
  }, [fetchUsers, currentUser?.id]); // Only depend on currentUser.id to avoid unnecessary re-renders

  if (isLoadingUsers) return <Layout><div>Loading users...</div></Layout>;
  if (errorLoadingUsers) return <Layout><div>Error loading users: {errorLoadingUsers}</div></Layout>;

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

  return (
    <Layout>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            {currentUser?.role === 'developer' && selectedFilterName && (
              <p className="text-sm text-muted-foreground mt-1">
                Filtered by {selectedFilterName}
              </p>
            )}
            {currentUser?.role === 'admin' && (
              <p className="text-sm text-muted-foreground mt-1">
                Manage your team members
              </p>
            )}
          </div>
          <div className="flex gap-2 items-center">
            {currentUser?.role === 'developer' && selectedFilterName && (
              <Card className="px-3 py-1">
                <p className="text-xs font-medium text-primary">
                  Viewing: {selectedFilterName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {filteredUsers.length} users found
                </p>
              </Card>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            {(canAddAdmin || canAddEmployee || canAddDeveloper) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline"><Plus className="mr-2 h-4 w-4" /> Add User</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {canAddDeveloper && <DropdownMenuItem onClick={() => navigate('/users/add-developer')}>Add Developer</DropdownMenuItem>}
                  {canAddAdmin && <DropdownMenuItem onClick={() => navigate('/users/add-admin')}>Add Admin</DropdownMenuItem>}
                  {canAddEmployee && <DropdownMenuItem onClick={() => navigate('/users/add-employee')}>Add Employee</DropdownMenuItem>}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Search Bar for Admin Users */}
        {currentUser?.role === 'admin' && (
          <Card>
            <CardContent className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users by name, email, or role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              {searchQuery && (
                <p className="text-xs text-muted-foreground mt-2">
                  {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''} found
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      {currentUser?.role === 'admin' && searchQuery ? (
                        <div>
                          <p className="text-muted-foreground">No users found matching "{searchQuery}"</p>
                          <p className="text-xs text-muted-foreground mt-1">Try adjusting your search terms</p>
                        </div>
                      ) : (
                        <p className="text-muted-foreground">No users found.</p>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell className="capitalize">{user.role}</TableCell>
                      <TableCell>
                        {user.positionDetails ? (
                          <div>
                            <div className="font-medium">{user.positionDetails.name}</div>
                            {user.positionDetails.department && (
                              <div className="text-sm text-muted-foreground">
                                {user.positionDetails.department}
                                {user.positionDetails.level && ` • ${user.positionDetails.level}`}
                              </div>
                            )}
                          </div>
                        ) : user.position ? (
                          <span className="text-muted-foreground">{user.position}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getUserNameById(user.createdByAdminId || user.createdBy)}</TableCell>
                      <TableCell className="text-right relative">
                        {/* Debug info */}
                        {process.env.NODE_ENV === 'development' && (
                          <div className="text-xs text-gray-500 mb-1">
                            Edit: {canEditPermissions ? 'Y' : 'N'}, Delete: {canDeleteUserPermission ? 'Y' : 'N'}
                          </div>
                        )}

                        {/* Show dropdown if user has any permissions */}
                        {(canEditPermissions || canDeleteUserPermission || true) ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="z-50">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  console.log('Edit permissions clicked for user:', user);
                                  if (user && user.id) {
                                    setSelectedUserForPermissions(user);
                                    setIsPermissionsDialogOpen(true);
                                  } else {
                                    console.error('User object is invalid:', user);
                                  }
                                }}
                              >
                                <Settings className="mr-2 h-4 w-4" /> Edit Permissions
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  console.log('Delete user clicked for user:', user);
                                  if (user && user.id) {
                                    setSelectedUserForDelete(user);
                                    setIsDeleteDialogOpen(true);
                                  } else {
                                    console.error('User object is invalid:', user);
                                  }
                                }}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash className="mr-2 h-4 w-4" /> Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                          <span className="text-gray-400 text-sm">No actions</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {selectedUserForPermissions && (
        <EditUserPermissionsDialog
          isOpen={isPermissionsDialogOpen}
          onClose={() => { setIsPermissionsDialogOpen(false); setSelectedUserForPermissions(null); }}
          user={selectedUserForPermissions}
          onSave={async (userId, permissions, serviceTypes) => {
            try {
              console.log('Attempting to update permissions for user:', userId, permissions, serviceTypes);
              await updateUserPermissions(userId, permissions, serviceTypes);
              console.log('Permissions updated successfully');
              await fetchUsers(); // Refresh the users list
              setIsPermissionsDialogOpen(false);
              setSelectedUserForPermissions(null);
            } catch (error) {
              console.error("Update permissions error:", error);
              alert(`Failed to update permissions: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
          }}
        />
      )}

      <EnhancedDeleteUserDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setSelectedUserForDelete(null);
        }}
        user={selectedUserForDelete}
        onConfirm={handleDeleteUser}
      />
    </Layout>
  );
} 