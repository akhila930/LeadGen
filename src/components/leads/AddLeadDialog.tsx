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
import { ServiceType, User, TrainingLeadStatus, WealthLeadStatus, LeadType } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface AddLeadDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

// Define base schema without cross-field validation
const baseFormSchema = z.object({
  // MANDATORY FIELDS
  name: z.string().min(1, 'Name is required'),
  // Email is optional; allow empty string or a valid email
  email: z.union([z.string().email('Invalid email format'), z.literal('')]).optional(),
  mobile: z.string().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),

  // REQUIRED FIELDS
  city: z.string().min(1, 'City is required'),
  serviceTypes: z.array(z.enum(["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as const)).min(1, "At least one service type is required"),
  leadSource: z.string().min(1, 'Lead source is required'),
  lead_status: z.enum(["hot", "warm", "cold", "not_contacted"] as const),
  status: z.string(),

  // OPTIONAL FIELDS
  referredBy: z.string().optional(),
  company: z.string().optional(), // Made optional
  aum: z.string().optional(), // Made optional
  assignedTo: z.string().uuid("Invalid user UUID").optional().nullable(),
  // New optional columns
  income: z.string().optional(),
  profession: z.string().optional(),
  hobbies: z.string().optional(),
});

// Use the base schema without conditional validation - all fields are now optional
const formSchema = baseFormSchema;

type FormValues = z.infer<typeof formSchema>;

export function AddLeadDialog({ isOpen, onClose }: AddLeadDialogProps) {
  const { addLead, users, currentUser, isLoadingUsers, hasServiceTypeAccess } = useCRM();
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
      // Employees can only assign to themselves
      filteredUsers = [currentUser];
    }
    
    console.log("Filtered users:", filteredUsers);
    return filteredUsers;
  }, [users, currentUser]);

  // Show loading state while users are being fetched
  if (isLoadingUsers) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Lead</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center">
            <p>Loading user data...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Determine default assignedTo based on user role
  const getDefaultAssignedTo = () => {
    if (!currentUser) return "";

    if (currentUser.role === 'admin') {
      // Admin users: default to themselves, but they can change it
      return currentUser.id;
    } else if (currentUser.role === 'employee') {
      // Employee users: auto-assign to themselves
      return currentUser.id;
    } else {
      // Developer users: no default assignment (they choose)
      return "";
    }
  };

  // Get default service types based on user access
  const getDefaultServiceTypes = () => {
    const allServiceTypes = ["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as ServiceType[];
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
      leadSource: "walk_in",
      referredBy: "",
      company: "",
      aum: "",
      assignedTo: getDefaultAssignedTo(),
      lead_status: "not_contacted",
      status: "new",
      // New optional fields
      income: "",
      profession: "",
      hobbies: "",
    },
  });

  // --- Draft persistence (sessionStorage) ---
  React.useEffect(() => {
    const draftKey = `leadCreateDraft`;

    // Restore draft on mount
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<FormValues>;
        const safeDraft: Partial<FormValues> = {
          ...draft,
          serviceTypes: Array.isArray(draft.serviceTypes) ? draft.serviceTypes : getDefaultServiceTypes(),
        };
        form.reset({
          ...form.getValues(),
          ...safeDraft,
        });
        toast({ description: 'Draft restored.' });
      }
    } catch {}

    // Persist minimal values on change
    const subscription = form.watch((value) => {
      try {
        const minimal: Partial<FormValues> = {
          name: value.name || '',
          email: value.email || '',
          mobile: value.mobile || '',
          city: value.city || '',
          serviceTypes: value.serviceTypes || [],
          leadSource: value.leadSource || 'walk_in',
          referredBy: value.referredBy || '',
          company: value.company || '',
          aum: value.aum || '',
          assignedTo: value.assignedTo || '',
          lead_status: value.lead_status || 'not_contacted',
          status: value.status || 'new',
          income: value.income || '',
          profession: value.profession || '',
          hobbies: value.hobbies || '',
        };
        sessionStorage.setItem(draftKey, JSON.stringify(minimal));
      } catch {}
    });

    return () => subscription.unsubscribe();
  }, [form, toast]);
  
  const leadSource = form.watch("leadSource");

  const handleSubmit = async (data: FormValues) => {
    try {
      const numericAum = data.aum ? parseFloat(data.aum) : undefined;

      const leadPayload = {
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          city: data.city,
          serviceTypes: data.serviceTypes,
          leadSource: data.leadSource,
          referredBy: data.referredBy,
          company: data.company,
          aum: (numericAum && !isNaN(numericAum)) ? numericAum : undefined,
          assignedTo: data.assignedTo || undefined,
          status: data.status as TrainingLeadStatus | WealthLeadStatus,
          lead_status: data.lead_status as LeadType,
      };

      await addLead(leadPayload);

      toast({
        title: "Lead added",
        description: `${data.name} has been added as a ${data.serviceTypes.join(', ')} lead.`,
      });

      form.reset();
      try { sessionStorage.removeItem('leadCreateDraft'); } catch {}
      onClose();
    } catch (error) {
      console.error('Error adding lead:', error);
      toast({
        title: "Error adding lead",
        description: error instanceof Error ? error.message : "Failed to add lead. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pb-4">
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
              name="leadSource"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead Source</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. walk_in, reference, facebook, website, etc." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                          <SelectValue placeholder="Select service types" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"]
                          .filter((type) => hasServiceTypeAccess(type as ServiceType))
                          .map((type) => (
                          <SelectItem key={type} value={type} disabled={field.value?.includes(type as ServiceType)}>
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
              
              {form.watch('serviceTypes').includes('training') && (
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
              )}

            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="leadSource"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Source</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select lead source" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="walk_in">Walk-in</SelectItem>
                        <SelectItem value="reference">Reference</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Show Assign To field for all roles with available users */}
              {availableUsers.length > 0 && (
                <FormField
                  control={form.control}
                  name="assignedTo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assign To</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select assignee" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableUsers.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name}
                              {user.positionDetails?.name && ` (${user.positionDetails.name})`}
                              {!user.positionDetails?.name && user.position && ` (${user.position})`}
                              {user.id === currentUser?.id && ' (You)'}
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

            {leadSource === "reference" && (
              <FormField
                control={form.control}
                name="referredBy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Referred By</FormLabel>
                    <FormControl>
                      <Input placeholder="Name of person who referred" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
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

            <FormField
              control={form.control}
              name="lead_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="hot">Hot</SelectItem>
                      <SelectItem value="warm">Warm</SelectItem>
                      <SelectItem value="cold">Cold</SelectItem>
                      <SelectItem value="not_contacted">Not Contacted</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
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
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="not_connected">Not Connected</SelectItem>
                      <SelectItem value="follow_up">Follow Up</SelectItem>
                      <SelectItem value="ready_to_attend">Ready to Attend</SelectItem>
                      <SelectItem value="attended">Attended</SelectItem>
                      <SelectItem value="interested">Interested</SelectItem>
                      <SelectItem value="consultation_done">Consultation Done</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
              <Button type="submit" className="w-full">Add Lead</Button>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
