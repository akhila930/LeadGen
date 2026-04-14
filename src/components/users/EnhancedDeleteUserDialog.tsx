import React, { useState, useEffect } from 'react';
import { User } from '@/types';
import { useCRM } from '@/context/hooks';
import { userService } from '@/services/userService';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, Users, FileText, UserCheck, Calendar, MessageSquare } from 'lucide-react';

interface DeletionImpact {
  employees: number;
  leads: number;
  customers: number;
  followups: number;
  communications: number;
}

interface EnhancedDeleteUserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onConfirm: (action: 'delete_all' | 'transfer', transferToAdminId?: string) => Promise<void>;
}

export function EnhancedDeleteUserDialog({
  isOpen,
  onClose,
  user,
  onConfirm
}: EnhancedDeleteUserDialogProps) {
  const { users } = useCRM();
  const [deletionAction, setDeletionAction] = useState<'delete_all' | 'transfer'>('transfer');
  const [transferToAdminId, setTransferToAdminId] = useState<string>('');
  const [impact, setImpact] = useState<DeletionImpact | null>(null);
  const [isLoadingImpact, setIsLoadingImpact] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Get available admins for transfer (excluding the user being deleted)
  const availableAdmins = users.filter(u => 
    u.role === 'admin' && 
    u.id !== user?.id
  );

  // Load deletion impact when dialog opens for admin users
  useEffect(() => {
    if (isOpen && user) {
      if (user.role === 'admin') {
        loadDeletionImpact();
        setDeletionAction('transfer'); // Default to transfer for admins
      } else {
        setDeletionAction('delete_all'); // Default to delete for non-admins
      }
    }
  }, [isOpen, user]);

  const loadDeletionImpact = async () => {
    if (!user) return;

    setIsLoadingImpact(true);
    try {
      // Call the userService to get impact
      const data = await userService.getAdminDeletionImpact(user.id);
      console.log('Impact data received:', data);
      setImpact(data);
    } catch (error) {
      console.error('Failed to load deletion impact:', error);
      // Set default impact data if function fails
      setImpact({
        employees: 0,
        leads: 0,
        customers: 0,
        followups: 0,
        communications: 0
      });
    } finally {
      setIsLoadingImpact(false);
    }
  };

  const handleConfirm = async () => {
    if (!user) return;
    
    setIsDeleting(true);
    try {
      await onConfirm(deletionAction, transferToAdminId || undefined);
      onClose();
    } catch (error) {
      console.error('Deletion failed:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    setDeletionAction('transfer');
    setTransferToAdminId('');
    setImpact(null);
    setIsLoadingImpact(false);
    setIsDeleting(false);
    onClose();
  };

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const canTransfer = isAdmin && availableAdmins.length > 0;
  const isTransferValid = !isAdmin || deletionAction === 'delete_all' || (deletionAction === 'transfer' && transferToAdminId);

  return (
    <AlertDialog open={isOpen} onOpenChange={handleClose}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Delete User: {user.name}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isAdmin
              ? "This admin has associated data. Choose how to handle the deletion:"
              : "This action cannot be undone. This will permanently delete the user and set their references to null."
            }
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          {/* Impact Summary for Admins */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Deletion Impact</CardTitle>
                <CardDescription>
                  Data associated with this admin:
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingImpact ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading impact analysis...</span>
                  </div>
                ) : impact ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-blue-500" />
                      <span className="text-sm">Employees:</span>
                      <Badge variant="secondary">{impact.employees}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Leads:</span>
                      <Badge variant="secondary">{impact.leads}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-purple-500" />
                      <span className="text-sm">Customers:</span>
                      <Badge variant="secondary">{impact.customers}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Follow-ups:</span>
                      <Badge variant="secondary">{impact.followups}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-cyan-500" />
                      <span className="text-sm">Communications:</span>
                      <Badge variant="secondary">{impact.communications}</Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Failed to load impact data</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Deletion Options for Admins */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Deletion Options</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={deletionAction} onValueChange={(value: 'delete_all' | 'transfer') => setDeletionAction(value)}>
                  {canTransfer && (
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="transfer" id="transfer" />
                      <Label htmlFor="transfer" className="flex-1">
                        <div>
                          <div className="font-medium">Transfer to another admin</div>
                          <div className="text-sm text-muted-foreground">
                            Move all employees, leads, customers, and data to another admin
                          </div>
                        </div>
                      </Label>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="delete_all" id="delete_all" />
                    <Label htmlFor="delete_all" className="flex-1">
                      <div>
                        <div className="font-medium text-destructive">Delete everything</div>
                        <div className="text-sm text-muted-foreground">
                          Permanently delete admin and all associated data
                        </div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>

                {/* Transfer Admin Selection */}
                {deletionAction === 'transfer' && canTransfer && (
                  <div className="mt-4">
                    <Label htmlFor="transfer-admin">Transfer to Admin:</Label>
                    <Select value={transferToAdminId} onValueChange={setTransferToAdminId}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select an admin to transfer data to" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableAdmins.map((admin) => (
                          <SelectItem key={admin.id} value={admin.id}>
                            {admin.name} ({admin.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Warning for no available admins */}
                {deletionAction === 'transfer' && !canTransfer && (
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-sm text-yellow-800">
                      No other admins available for transfer. You must delete all data.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <AlertDialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleConfirm}
            disabled={!isTransferValid || isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isAdmin && deletionAction === 'transfer' ? 'Transferring...' : 'Deleting...'}
              </>
            ) : (
              isAdmin
                ? (deletionAction === 'transfer' ? 'Transfer & Delete' : 'Delete Everything')
                : 'Delete User'
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
