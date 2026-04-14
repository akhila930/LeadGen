import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCRM } from '@/context/hooks';
import { Role, User, UserPermissions, DEFAULT_ADMIN_PERMISSIONS, DEFAULT_EMPLOYEE_PERMISSIONS, Position } from '@/types';
import { PositionService } from '@/services/positionService';
import { useToast } from '@/hooks/use-toast';
// Placeholder for permissions component
// import { PermissionsEditor } from './PermissionsEditor';

interface AddUserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  // onUserAdded: (newUser: User) => void; // Callback after successful add
}

// Base schema
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
  role: z.enum(['developer', 'admin', 'employee']),
  positionId: z.string().uuid().optional(),
  createdBy: z.string().uuid().optional().nullable(),
  permissions: z.any(),
});

type FormValues = z.infer<typeof formSchema>;

export function AddUserDialog({ isOpen, onClose }: AddUserDialogProps) {
  const { currentUser, users, addUser } = useCRM();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [positions, setPositions] = useState<Position[]>([]);

  // Determine which roles the current user can create
  const creatableRoles = currentUser?.role === 'developer'
    ? ['developer', 'admin', 'employee'] as const
    : currentUser?.role === 'admin'
    ? ['employee'] as const
    : [] as const;

  // Load positions when dialog opens
  useEffect(() => {
    if (isOpen) {
      loadPositions();
    }
  }, [isOpen]);

  const loadPositions = async () => {
    try {
      const data = await PositionService.getPositions(false); // Only active positions
      setPositions(data);
    } catch (error) {
      console.error('Error loading positions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load positions. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: creatableRoles[0],
      positionId: undefined,
      createdBy: currentUser?.id || null,
      permissions: DEFAULT_EMPLOYEE_PERMISSIONS,
    },
  });

  // Update default permissions when role changes
  const selectedRole = form.watch('role');
  useEffect(() => {
    if (selectedRole === 'developer') {
      form.setValue('permissions', {
        canManageUsers: true,
        canManageLeads: true,
        canManageCustomers: true,
        canViewReports: true,
        canManageSettings: true
      });
    } else if (selectedRole === 'admin') {
      form.setValue('permissions', {
        canManageUsers: true,
        canManageLeads: true,
        canManageCustomers: true,
        canViewReports: true,
        canManageSettings: false
      });
    } else {
      form.setValue('permissions', DEFAULT_EMPLOYEE_PERMISSIONS);
    }
  }, [selectedRole, form]);

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    const userDataForApi = {
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role,
      positionId: data.positionId,
      permissions: data.permissions,
      serviceTypeAccess: ['training', 'advisory', 'insurance'], // Default access to all service types
      createdByAdminId: currentUser?.role === 'developer' ? null : currentUser?.id,
    };

    try {
      await addUser(userDataForApi);
      toast({ title: "User Created", description: `User ${data.name} has been added as a ${data.role}.` });
      form.reset();
      onClose();
    } catch (error) {
      console.error("Failed to add user:", error);
      toast({
        title: "Error Creating User",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Fill in the details for the new user and assign permissions.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            {/* Basic Info Fields */}
            <FormField name="name" control={form.control} render={({ field }) => (
              <FormItem> <FormLabel>Name</FormLabel> <FormControl><Input {...field} /></FormControl> <FormMessage /> </FormItem>
            )} />
            <FormField name="email" control={form.control} render={({ field }) => (
              <FormItem> <FormLabel>Email</FormLabel> <FormControl><Input type="email" {...field} /></FormControl> <FormMessage /> </FormItem>
            )} />
            <FormField name="password" control={form.control} render={({ field }) => (
              <FormItem> <FormLabel>Password</FormLabel> <FormControl><Input type="password" {...field} /></FormControl> <FormMessage /> </FormItem>
            )} />

            {/* Role Selection */}
            <FormField name="role" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>System Role</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {creatableRoles.map(role => (
                      <SelectItem key={role} value={role}>
                        {role.charAt(0).toUpperCase() + role.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            {/* Position Selection - Only for employees */}
            {selectedRole === 'employee' && (
              <FormField name="positionId" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Position</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a position" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {positions.map(position => (
                        <SelectItem key={position.id} value={position.id}>
                          <div className="flex flex-col">
                            <span>{position.name}</span>
                            {position.department && (
                              <span className="text-xs text-muted-foreground">
                                {position.department}
                                {position.level && ` • ${position.level}`}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            {/* TODO: Permissions Editor Component Placeholder */}
            <div>
                <h3 className="text-lg font-medium mb-2">Permissions</h3>
                <div className="p-4 border rounded-md bg-muted/40">
                    <p className="text-sm text-muted-foreground">Permissions editor UI will go here. Currently uses defaults based on selected role.</p>
                     {/* Example: <PermissionsEditor control={form.control} name="permissions" /> */}
                </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Creating User..." : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
} 