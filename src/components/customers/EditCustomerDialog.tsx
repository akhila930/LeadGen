import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCRM } from "@/context/hooks";
import { Customer, ServiceType, ServiceTypeEnum, PaymentType, CustomerStatus, CustomerStatusEnum, User } from "@/types";
import { useToast } from "@/hooks/use-toast";
import {
  requiresPaymentFields,
  getServiceTypePaymentSummary
} from "@/lib/serviceTypes";
import { validateCustomerData } from "@/lib/validation/serviceValidation";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StepDatePicker } from "@/components/ui/step-date-picker";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { Check, ChevronsUpDown } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface EditCustomerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
}

const PaymentTypeValues = [
  "full_payment",
  "partial_payment",
  "card",
  "bank_transfer",
  "cash",
  "installment",
] as const;

const PaymentStatusValues = [
  "completed",
  "not_completed",
] as const;

const formSchema = z.object({
  // MANDATORY FIELDS
  name: z.string().min(1, "Name is required"),
  // Email is optional; allow empty string or a valid email
  email: z.union([z.string().email("Invalid email format"), z.literal("")]).optional(),
  mobile: z.string().regex(/^\d{10}$/, "Mobile number must be exactly 10 digits"),

  // REQUIRED FIELDS
  city: z.string().min(1, "City is required"),
  serviceTypes: z.array(z.string()).min(1, "At least one service type is required"),
  status: z.string(),

  // OPTIONAL FIELDS
  address: z.string().optional(),
  assignedTo: z.string().uuid("Invalid user UUID").optional().nullable(),
  startDate: z.date().optional(),
  dob: z.date().optional().nullable(),
  aum: z.string().optional(), // Made optional
  company: z.string().optional(), // Made optional
  paymentType: z.enum(PaymentTypeValues).optional(),
  paymentStatus: z.enum(["completed", "not_completed"]).optional(),
  batchNo: z.string().optional(),
  nextRenewal: z.date().optional().nullable(),
  nextReview: z.date().optional().nullable(),
  reviewRemarks: z.string().optional(),
  welcomeEmail: z.boolean().optional(),
  community: z.boolean().optional(),
  calls: z.boolean().optional(),
  // New optional columns
  income: z.string().optional(),
  profession: z.string().optional(),
  hobbies: z.string().optional(),
});

const enhancedFormSchema = formSchema.superRefine((data, ctx) => {
  // Use the comprehensive validation utility
  const validation = validateCustomerData({
    serviceTypes: data.serviceTypes as ServiceType[],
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

type FormValues = z.infer<typeof enhancedFormSchema>;

export function EditCustomerDialog({ isOpen, onClose, customer }: EditCustomerDialogProps) {
  const { updateCustomer, users, currentUser, hasServiceTypeAccess } = useCRM();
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

  const serviceTypes: ServiceType[] = ["training", "equity", "insurance", "mutual_funds", "pms", "aif", "others"];
  const paymentTypes: PaymentType[] = ['full_payment', 'partial_payment', 'card', 'bank_transfer', 'cash', 'installment'];
  const paymentStatuses: Array<'completed' | 'not_completed'> = ['completed', 'not_completed'];

  // Determine assignedTo based on user role
  const getAssignedTo = () => {
    if (!currentUser) return customer.assignedTo || null;

    if (currentUser.role === 'admin') {
      // Admin users: assign to themselves
      return currentUser.id;
    } else if (currentUser.role === 'employee') {
      // Employee users: assign to their associated admin
      return currentUser.createdByAdminId || customer.assignedTo || null;
    } else {
      // Developer users: keep existing assignment
      return customer.assignedTo || null;
    }
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(enhancedFormSchema),
    defaultValues: {
      name: customer.name || "",
      email: customer.email || "",
      mobile: customer.mobile || "",
      city: customer.city || "",
      address: customer.address || "",
      status: customer.status || CustomerStatusEnum.ACTIVE,
      assignedTo: getAssignedTo(),
      startDate: customer.startDate ? new Date(customer.startDate) : undefined,
      dob: customer.dob ? new Date(customer.dob) : null,
      aum: customer.aum?.toString() || "",
      paymentType: customer.paymentType && paymentTypes.includes(customer.paymentType) ? customer.paymentType : undefined,
      paymentStatus: customer.paymentStatus || undefined,
      batchNo: customer.batchNo || "",
      nextRenewal: customer.nextRenewal ? new Date(customer.nextRenewal) : null,
      nextReview: customer.nextReview ? new Date(customer.nextReview) : null,
      reviewRemarks: customer.reviewRemarks || "",
      company: customer.company || "",
      serviceTypes: customer.serviceTypes || [ServiceTypeEnum.TRAINING] as ServiceType[],
      welcomeEmail: customer.engagementFlags?.welcomeEmail || false,
      community: customer.engagementFlags?.community || false,
      calls: customer.engagementFlags?.calls || false,
      // New optional fields
      income: customer.income ? String(customer.income) : "",
      profession: customer.profession || "",
      hobbies: customer.hobbies || "",
    },
  });

  // --- Draft persistence (sessionStorage) ---
  React.useEffect(() => {
    const draftKey = `customerEditDraft:${customer.id}`;

    // Restore draft when dialog opens
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw && isOpen) {
        const draft = JSON.parse(raw) as Partial<FormValues> & {
          startDate?: string; dob?: string | null; nextRenewal?: string | null; nextReview?: string | null;
        };
        const values: Partial<FormValues> = {
          ...draft,
          startDate: draft.startDate ? new Date(draft.startDate) : undefined,
          dob: draft.dob ? new Date(draft.dob) : null,
          nextRenewal: draft.nextRenewal ? new Date(draft.nextRenewal) : null,
          nextReview: draft.nextReview ? new Date(draft.nextReview) : null,
        };
        form.reset({
          ...form.getValues(),
          ...values,
        });
      }
    } catch {}

    const subscription = form.watch((value) => {
      try {
        const minimal: Partial<FormValues> = {
          name: value.name || '',
          email: value.email || '',
          mobile: value.mobile || '',
          city: value.city || '',
          address: value.address || '',
          status: value.status || 'active',
          assignedTo: value.assignedTo || undefined,
          startDate: value.startDate || undefined,
          dob: value.dob || null,
          aum: value.aum || '',
          paymentType: value.paymentType,
          paymentStatus: value.paymentStatus,
          batchNo: value.batchNo || '',
          nextRenewal: value.nextRenewal || null,
          nextReview: value.nextReview || null,
          reviewRemarks: value.reviewRemarks || '',
          company: value.company || '',
          serviceTypes: value.serviceTypes || [],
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
  }, [customer.id, isOpen, form]);

  // Watch service types to determine if payment fields should be shown
  const selectedServiceTypes = form.watch("serviceTypes") as ServiceType[];
  const showPaymentFields = requiresPaymentFields(selectedServiceTypes || []);
  const paymentSummary = getServiceTypePaymentSummary(selectedServiceTypes || []);
  
  React.useEffect(() => {
    if (customer && isOpen) {
      const assignedTo = (() => {
        if (!currentUser) return customer.assignedTo || null;

        if (currentUser.role === 'admin') {
          return currentUser.id;
        } else if (currentUser.role === 'employee') {
          return currentUser.createdByAdminId || customer.assignedTo || null;
        } else {
          return customer.assignedTo || null;
        }
      })();

      form.reset({
        name: customer.name || "",
        email: customer.email || "",
        mobile: customer.mobile || "",
        city: customer.city || "",
        address: customer.address || "",
        status: customer.status || CustomerStatusEnum.ACTIVE,
        assignedTo: assignedTo,
        startDate: customer.startDate ? new Date(customer.startDate) : undefined,
        dob: customer.dob ? new Date(customer.dob) : null,
        aum: customer.aum?.toString() || "",
        paymentType: customer.paymentType && paymentTypes.includes(customer.paymentType) ? customer.paymentType : undefined,
        paymentStatus: customer.paymentStatus || undefined,
        batchNo: customer.batchNo || "",
        nextRenewal: customer.nextRenewal ? new Date(customer.nextRenewal) : null,
        nextReview: customer.nextReview ? new Date(customer.nextReview) : null,
        reviewRemarks: customer.reviewRemarks || "",
        company: customer.company || "",
        serviceTypes: customer.serviceTypes || [ServiceTypeEnum.TRAINING] as ServiceType[],
        welcomeEmail: customer.engagementFlags?.welcomeEmail || false,
        community: customer.engagementFlags?.community || false,
        calls: customer.engagementFlags?.calls || false,
      }, { keepValues: false });
    }
  }, [customer, isOpen, form, currentUser]);
  
  const getStatusOptions = () => {
    if ((customer?.serviceTypes ?? []).includes("training")) {
      return [
        { value: "email_sent", label: "Email Sent" },
        { value: "form_filled", label: "Form Filled" },
        { value: "payment_made", label: "Payment Made" },
        { value: "documents_submitted", label: "Documents Submitted" },
        { value: "classes_started", label: "Classes Started" },
        { value: "completed", label: "Completed" },
      ];
    } else {
      return [
        { value: "email_sent", label: "Email Sent" },
        { value: "form_filled", label: "Form Filled" },
        { value: "account_started", label: "Account Started" },
        { value: "initial_investment", label: "Initial Investment" },
        { value: "active", label: "Active" },
      ];
    }
  };
  
  const onSubmit = async (data: FormValues) => {
    console.log("Submitting data:", data);
    console.log("Service types from form data:", data.serviceTypes);
    const aumValue = data.aum ? parseFloat(data.aum) : undefined;
    if (data.aum && isNaN(aumValue)) {
        toast({ title: "Invalid Total Investment", description: "Total Investment must be a valid number.", variant: "destructive" });
        return;
    }

    // Use the assignedTo value from the form (admin's selection)
    const finalAssignedTo = data.assignedTo || undefined;

    // Parse income as number
    const incomeValue = data.income ? parseFloat(data.income) : undefined;

    const payload = {
      ...data,
      id: customer.id,
      assignedTo: finalAssignedTo,
      aum: aumValue,
      address: data.address || "",
      reviewRemarks: data.reviewRemarks || "",
      batchNo: data.batchNo || "",
      company: data.company || "",
      dob: data.dob || undefined,
      nextRenewal: data.nextRenewal || undefined,
      nextReview: data.nextReview || undefined,
      serviceTypes: data.serviceTypes || [], // Explicitly include service types
      engagementFlags: {
        welcomeEmail: data.welcomeEmail || false,
        community: data.community || false,
        calls: data.calls || false,
      },
      // New optional fields
      income: incomeValue,
      profession: data.profession || undefined,
      hobbies: data.hobbies || undefined,
      welcomeEmail: undefined,
      community: undefined,
      calls: undefined,
    };

    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

    console.log("Update payload:", payload);
    console.log("Service types in payload:", payload.serviceTypes);

    try {
      await updateCustomer(payload as Partial<Omit<Customer, 'createdAt' | 'createdBy'> & { id: string }>);
      toast({ title: "Success", description: "Customer updated successfully." });
      try { sessionStorage.removeItem(`customerEditDraft:${customer.id}`); } catch {}
      onClose();
    } catch (error) {
      console.error("Failed to update customer:", error);
      toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to update customer.", variant: "destructive" });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Customer</DialogTitle>
          <p className="text-sm text-muted-foreground capitalize">
            Service Types: {(customer.serviceTypes ?? []).map(type => type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())).join(', ')}
          </p>
        </DialogHeader>
        <ScrollArea className="h-[70vh] pr-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pb-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      <Input
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={10}
                        placeholder="Mobile number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Address" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getStatusOptions().map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* Show Assign To for Developer and Admin */}
              {(currentUser?.role === "developer" || currentUser?.role === "admin") && (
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <StepDatePicker date={field.value || undefined} setDate={field.onChange} />
                    <FormMessage />
                  </FormItem>
                )}
              />
              {showPaymentFields ? (
              <FormField
                control={form.control}
                name="nextRenewal"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Next Renewal Date *</FormLabel>
                    <StepDatePicker date={field.value || undefined} setDate={field.onChange} />
                    <FormMessage />
                  </FormItem>
                )}
              />
              ) : (
                <>
                  <FormField
                    control={form.control}
                    name="nextReview"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Next Review Date</FormLabel>
                        <StepDatePicker date={field.value || undefined} setDate={field.onChange} />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="reviewRemarks"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Review Remarks</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter review remarks" {...field} value={field.value || ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}
            </div>
            <FormField
              control={form.control}
              name="aum"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Total Investment (Optional)</FormLabel>
                  <FormControl>
                    <Input type="text" placeholder="Total Investment" {...field} />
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
                      if (!currentTypes.includes(value as ServiceType)) {
                        field.onChange([...currentTypes, value as ServiceType]);
                      }
                    }}
                    value={undefined}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select service types to add" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {serviceTypes
                        .filter((type) => hasServiceTypeAccess(type))
                        .map((type) => (
                        <SelectItem key={type} value={type} disabled={field.value?.includes(type as ServiceType)}>
                          {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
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
                        <span className="capitalize">{type.replace(/_/g, ' ')}</span>
                        <button
                          type="button"
                          onClick={() => {
                            field.onChange(field.value.filter(t => t !== type));
                          }}
                          className="text-muted-foreground hover:text-foreground text-lg font-bold leading-none ml-1"
                          aria-label={`Remove ${type}`}
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            {showPaymentFields && (
              <div className="border-t pt-4 space-y-4">
                <div className="mb-3">
                  <h4 className="text-sm font-medium text-blue-600">Payment Information</h4>
                  <p className="text-xs text-muted-foreground">
                    Required for: {paymentSummary.paidServices.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}
                  </p>
                </div>

                <FormField
                  control={form.control}
                  name="paymentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PaymentTypeValues.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="not_completed">Not Completed</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
            <FormField
              control={form.control}
              name="batchNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Batch No (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Batch No" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="company"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company{showPaymentFields ? ' *' : ' (Optional)'}</FormLabel>
                  <FormControl>
                    <Input placeholder="Company name" {...field} />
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

            <div className="flex items-center space-x-4">
              <FormField control={form.control} name="welcomeEmail" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="!mt-0">Welcome Email Sent</FormLabel></FormItem>)} />
              <FormField control={form.control} name="community" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="!mt-0">Community Joined</FormLabel></FormItem>)} />
              <FormField control={form.control} name="calls" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="!mt-0">Calls Made</FormLabel></FormItem>)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
