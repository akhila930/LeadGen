import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useCRM } from "@/context/hooks";
import { useToast } from "@/hooks/use-toast";
import { unifiedReviewService } from "@/services/unifiedReviewService";
import { ServiceType, User } from "@/types";
import { DatePicker } from "@/components/ui/date-picker";
import {
  requiresPaymentFields,
  getServiceTypePaymentSummary
} from "@/lib/serviceTypes";
import { validateCustomerData } from "@/lib/validation/serviceValidation";

interface AddCustomerDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const baseFormSchema = z.object({
  // MANDATORY FIELDS
  name: z.string().min(1, 'Name is required'),
  // Email is optional; allow empty string or a valid email
  email: z.union([z.string().email('Invalid email format'), z.literal('')]).optional(),
  mobile: z.string().min(10, 'Mobile number must be at least 10 digits'),

  // REQUIRED FIELDS
  city: z.string().min(1, 'City is required'),
  serviceTypes: z.array(z.enum(["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as const)).min(1, "At least one service type is required"),
  startDate: z.date(),

  // OPTIONAL FIELDS
  assignedTo: z.string().optional(),
  dob: z.date().optional(),
  address: z.string().optional(),
  aum: z.string().optional(), // Made optional
  company: z.string().optional(), // Made optional
  paymentType: z.enum(['full_payment', 'partial_payment']).optional(),
  paymentStatus: z.enum(['Completed', 'Not Completed']).optional(),
  nextRenewal: z.date().optional(),
  nextReview: z.date().optional(),
  reviewRemarks: z.string().optional(),
  batchNo: z.string().optional(),
  welcomeEmail: z.boolean(),
  community: z.boolean(),
  calls: z.boolean(),
  // New optional columns
  income: z.string().optional(),
  profession: z.string().optional(),
  hobbies: z.string().optional(),
});

// Enhanced schema with comprehensive validation for paid services
const formSchema = baseFormSchema.superRefine((data, ctx) => {
  // Use the comprehensive validation utility
  const validation = validateCustomerData({
    serviceTypes: data.serviceTypes,
    paymentType: data.paymentType,
    paymentStatus: data.paymentStatus,
    nextRenewal: data.nextRenewal,
    nextReview: data.nextReview,
    company: data.company,
    aum: data.aum
  });

  // Add validation errors to the form context
  validation.errors.forEach(error => {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: error.message,
      path: [error.field],
    });
  });

  // Log warnings for debugging
  if (validation.warnings.length > 0) {
    console.log('Customer validation warnings:', validation.warnings);
  }
});

type FormValues = z.infer<typeof formSchema>;

export function AddCustomerDialog({ isOpen, onClose }: AddCustomerDialogProps) {
  const { addCustomer, users, currentUser, isLoadingUsers, hasServiceTypeAccess } = useCRM();
  const { toast } = useToast();

  // Get available roles based on current user
  const availableUsers = React.useMemo(() => {
    console.log("Calculating available users. Current user:", currentUser);
    console.log("All users:", users);
    
    if (!currentUser || !users) {
      console.log("No current user or users array is empty");
      return [];
    }
    
    let filteredUsers: User[] = [];
    
    if (currentUser.role === 'developer') {
      // Developers can assign to all users except other developers
      filteredUsers = users.filter(u => u.role !== 'developer');
    } else if (currentUser.role === 'admin') {
      // Admins can assign to themselves and their subordinates (employees they created)
      filteredUsers = users.filter(u =>
        u.id === currentUser.id || // Include themselves
        (u.role === 'employee' && u.createdByAdminId === currentUser.id) // Include their employees
      );
    } else if (currentUser.role === 'employee') {
      // For employees, show only themselves if they have assignCustomers permission
      if (currentUser.permissions?.assignCustomers) {
        filteredUsers = [currentUser];
      }
    }
    
    console.log("Filtered users:", filteredUsers);
    return filteredUsers;
  }, [users, currentUser]);

  // Determine default assignedTo based on user role
  const getDefaultAssignedTo = () => {
    if (!currentUser) return "";

    if (currentUser.role === 'admin') {
      // Admin users: auto-assign to themselves
      return currentUser.id;
    } else if (currentUser.role === 'employee') {
      // Employee users: auto-assign to their associated admin
      return currentUser.createdByAdminId || "";
    } else {
      // Developer users: no default assignment (they choose)
      return "";
    }
  };

  // Get default service types based on user access
  const getDefaultServiceTypes = () => {
    const allServiceTypes = ["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as const;
    const accessibleTypes = allServiceTypes.filter(type => hasServiceTypeAccess(type));
    return accessibleTypes.length > 0 ? [accessibleTypes[0]] : [];
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      mobile: "",
      city: "",
      serviceTypes: getDefaultServiceTypes(),
      startDate: new Date(),
      assignedTo: getDefaultAssignedTo(),
      dob: undefined,
      address: "",
      paymentType: "full_payment",
      aum: "",
      nextRenewal: undefined,
      nextReview: undefined,
      reviewRemarks: "",
      batchNo: "",
      company: "",
      welcomeEmail: false,
      community: false,
      calls: false,
      // New optional fields
      income: "",
      profession: "",
      hobbies: "",
    },
  });

  // --- Draft persistence (sessionStorage) ---
  React.useEffect(() => {
    const draftKey = `customerCreateDraft`;

    // Restore draft on mount
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<FormValues>;
        const values: Partial<FormValues> = {
          ...draft,
          startDate: draft.startDate ? new Date(draft.startDate as unknown as string) : new Date(),
          nextRenewal: draft.nextRenewal ? new Date(draft.nextRenewal as unknown as string) : undefined,
          nextReview: draft.nextReview ? new Date(draft.nextReview as unknown as string) : undefined,
          dob: draft.dob ? new Date(draft.dob as unknown as string) : undefined,
        };
        form.reset({
          ...form.getValues(),
          ...values,
        });
        toast({ description: 'Draft restored.' });
      }
    } catch {}

    // Persist minimal on change
    const subscription = form.watch((value) => {
      try {
        const minimal: Partial<FormValues> = {
          name: value.name || '',
          email: value.email || '',
          mobile: value.mobile || '',
          city: value.city || '',
          serviceTypes: value.serviceTypes || [],
          startDate: value.startDate || new Date(),
          assignedTo: value.assignedTo || '',
          dob: value.dob || undefined,
          address: value.address || '',
          aum: value.aum || '',
          paymentType: value.paymentType,
          paymentStatus: value.paymentStatus,
          nextRenewal: value.nextRenewal || undefined,
          nextReview: value.nextReview || undefined,
          reviewRemarks: value.reviewRemarks || '',
          batchNo: value.batchNo || '',
          company: value.company || '',
          welcomeEmail: !!value.welcomeEmail,
          community: !!value.community,
          calls: !!value.calls,
          income: value.income || '',
          profession: value.profession || '',
          hobbies: value.hobbies || '',
        } as Partial<FormValues>;
        sessionStorage.setItem(draftKey, JSON.stringify(minimal));
      } catch {}
    });

    return () => subscription.unsubscribe();
  }, [form, toast]);

  // Watch service types to determine if payment fields should be shown
  const selectedServiceTypes = form.watch("serviceTypes");
  const showPaymentFields = requiresPaymentFields(selectedServiceTypes || []);
  const paymentSummary = getServiceTypePaymentSummary(selectedServiceTypes || []);

  // Show loading state while users are being fetched
  if (isLoadingUsers) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center">
            <p>Loading user data...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const handleSubmit = async (data: FormValues) => {
    try {
      const numericAum = data.aum ? parseFloat(data.aum) : undefined;

      // Use the assignedTo value from the form (admin's selection)
      const finalAssignedTo = data.assignedTo || undefined;

      // Parse income as number
      const numericIncome = data.income ? parseFloat(data.income) : undefined;

      const customerPayload = {
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        city: data.city,
        serviceTypes: data.serviceTypes,
        startDate: data.startDate || new Date(),
        assignedTo: finalAssignedTo,
        dob: data.dob,
        address: data.address,
        engagementFlags: {
          welcomeEmail: data.welcomeEmail,
          community: data.community,
          calls: data.calls,
        },
        status: "active",
        aum: (numericAum && !isNaN(numericAum)) ? numericAum : undefined,
        paymentType: data.paymentType,
        nextRenewal: data.nextRenewal,
        nextReview: data.nextReview,
        reviewRemarks: data.reviewRemarks,
        batchNo: data.batchNo,
        company: data.company,
        // New optional fields
        income: (numericIncome && !isNaN(numericIncome)) ? numericIncome : undefined,
        profession: data.profession || undefined,
        hobbies: data.hobbies || undefined,
      };

      console.log('Sending customer payload:', customerPayload);
      const newCustomer = await addCustomer(customerPayload);

      // Set initial review using unified service if review data provided
      if (newCustomer && (data.nextReview || data.reviewRemarks)) {
        try {
          await unifiedReviewService.setInitialReview(newCustomer.id, {
            nextReview: data.nextReview,
            reviewRemarks: data.reviewRemarks,
          });
        } catch (reviewError) {
          console.error('Error setting initial review:', reviewError);
          // Don't fail the customer creation for review errors
        }
      }

      toast({
        title: "Customer added",
        description: `${data.name} has been added as a ${data.serviceTypes.join(', ')} customer.`,
      });

      form.reset();
      try { sessionStorage.removeItem('customerCreateDraft'); } catch {}
      onClose();
    } catch (error) {
      console.error('Error adding customer:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add customer. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add New Customer</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[70vh] pr-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pb-4">
            {/* Basic Information */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Customer name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Email address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile</FormLabel>
                    <FormControl>
                      <Input placeholder="Mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input placeholder="City" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="serviceTypes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service Types</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        const currentTypes = field.value || [];
                        if (!currentTypes.includes(value as typeof currentTypes[0])) {
                          field.onChange([...currentTypes, value as typeof currentTypes[0]]);
                        }
                      }}
                      value={undefined}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as const)
                          .filter((type) => hasServiceTypeAccess(type))
                          .map((type) => (
                          <SelectItem key={type} value={type} disabled={field.value?.includes(type)}>
                            {type === "PMS" ? "PMS" : type === "AIF" ? "AIF" : type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {field.value?.map((type) => (
                        <div
                          key={type}
                          className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md text-sm"
                        >
                          <span>{type === "PMS" ? "PMS" : type === "AIF" ? "AIF" : type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ')}</span>
                          <button
                            type="button"
                            onClick={() => {
                              field.onChange(field.value.filter(t => t !== type));
                            }}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <DatePicker
                      date={field.value}
                      setDate={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Show Assign To field for developers and admins */}
              {(currentUser?.role === 'developer' || currentUser?.role === 'admin') && (
                <FormField
                  control={form.control}
                  name="assignedTo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assign To</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select assignee" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableUsers.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name} ({user.position})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Additional Information */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dob"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date of Birth</FormLabel>
                    <DatePicker
                      date={field.value}
                      setDate={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="Address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* New Optional Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="income"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Income (Optional)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Annual income" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="profession"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profession (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Occupation/profession" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="hobbies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hobbies (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Hobbies and interests" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Payment Information - Only show for paid services */}
            {showPaymentFields && (
              <>
                <div className="border-t pt-4">
                  <div className="mb-3">
                    <h4 className="text-sm font-medium text-blue-600">Payment Information</h4>
                    <p className="text-xs text-muted-foreground">
                      Required for: {paymentSummary.paidServices.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="paymentType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Type *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select payment type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="full_payment">Full Payment</SelectItem>
                              <SelectItem value="partial_payment">Partial Payment</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nextRenewal"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Next Renewal Date *</FormLabel>
                          <DatePicker
                            date={field.value}
                            setDate={field.onChange}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Total Investment field - show for all service types */}
            <FormField
              control={form.control}
              name="aum"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Investment (Optional)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Total Investment value" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Engagement Flags */}
            <div className="space-y-2">
              <FormLabel>Engagement Status</FormLabel>
              <div className="flex gap-4">
                <FormField
                  control={form.control}
                  name="welcomeEmail"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Welcome Email</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="community"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Community</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="calls"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Calls</FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </div>

              <Button type="submit" className="w-full">Add Customer</Button>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
