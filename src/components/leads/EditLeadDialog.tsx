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
import { Lead, ServiceType, TrainingLeadStatus, WealthLeadStatus, User, LeadType } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface EditLeadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead;
}

// Base schema with editable service types
const formSchema = z.object({
  // MANDATORY FIELDS
  name: z.string().min(1, 'Name is required'),
  // Email is optional; allow empty string or a valid email
  email: z.union([z.string().email('Invalid email format'), z.literal('')]).optional(),
  mobile: z.string().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),

  // REQUIRED FIELDS
  city: z.string().min(1, 'City is required'),
  leadSource: z.string().min(1, 'Lead source is required'),
  lead_status: z.enum(["hot", "warm", "cold", "not_contacted"] as const),
  status: z.string(),
  serviceTypes: z.array(z.enum(["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as const)).min(1, "At least one service type is required"),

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

type FormValues = z.infer<typeof formSchema>;

export function EditLeadDialog({ isOpen, onClose, lead }: EditLeadDialogProps) {
  const { updateLead, users, currentUser, isLoadingUsers, hasServiceTypeAccess } = useCRM();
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
      // For employees, show only themselves if they have assignLeads permission
      if (currentUser.permissions?.assignLeads) {
        filteredUsers = [currentUser];
      }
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
            <DialogTitle>Edit Lead</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center">
            <p>Loading user data...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Determine assignedTo based on user role
  const getAssignedTo = () => {
    if (!currentUser) return lead.assignedTo || "";

    if (currentUser.role === 'admin') {
      // Admin users: assign to themselves
      return currentUser.id;
    } else if (currentUser.role === 'employee') {
      // Employee users: keep existing assignment (don't auto-change to admin)
      return lead.assignedTo || currentUser.id;
    } else {
      // Developer users: keep existing assignment
      return lead.assignedTo || "";
    }
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: lead.name || "",
      email: lead.email || "",
      mobile: lead.mobile || "",
      city: lead.city || "",
      leadSource: lead.leadSource || "walk_in",
      referredBy: lead.referredBy || "",
      company: lead.company || "",
      // Revert: Convert number back to string for input
      aum: lead.aum ? String(lead.aum) : "",
      assignedTo: getAssignedTo(),
      lead_status: lead.lead_status || "not_contacted",
      status: lead.status || "new",
      serviceTypes: lead.serviceTypes || [],
      // New optional fields
      income: lead.income ? String(lead.income) : "",
      profession: lead.profession || "",
      hobbies: lead.hobbies || "",
    },
  });

  // --- Draft persistence (sessionStorage) ---
  React.useEffect(() => {
    const draftKey = `leadEditDraft:${lead.id}`;

    // Restore draft when opening
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw && isOpen) {
        const draft = JSON.parse(raw) as Partial<FormValues>;
        form.reset({
          ...form.getValues(),
          ...draft,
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
          leadSource: value.leadSource || 'walk_in',
          referredBy: value.referredBy || '',
          company: value.company || '',
          aum: value.aum || '',
          assignedTo: value.assignedTo || '',
          lead_status: value.lead_status || 'not_contacted',
          status: value.status || 'new',
          serviceTypes: value.serviceTypes || [],
          income: value.income || '',
          profession: value.profession || '',
          hobbies: value.hobbies || '',
        };
        sessionStorage.setItem(draftKey, JSON.stringify(minimal));
      } catch {}
    });

    return () => subscription.unsubscribe();
  }, [lead.id, isOpen, form]);

  // Reset form when lead or dialog state changes
  React.useEffect(() => {
    if (lead && isOpen) {
      const assignedTo = (() => {
        if (!currentUser) return lead.assignedTo || "";

        if (currentUser.role === 'admin') {
          return currentUser.id;
        } else if (currentUser.role === 'employee') {
          return currentUser.createdByAdminId || lead.assignedTo || "";
        } else {
          return lead.assignedTo || "";
        }
      })();

      form.reset({
        name: lead.name || "",
        email: lead.email || "",
        mobile: lead.mobile || "",
        city: lead.city || "",
        leadSource: lead.leadSource || "walk_in",
        referredBy: lead.referredBy || "",
        company: lead.company || "",
        aum: lead.aum ? String(lead.aum) : "", // Revert: Convert number to string
        assignedTo: assignedTo,
        lead_status: lead.lead_status || "not_contacted",
        status: lead.status || "new",
        serviceTypes: lead.serviceTypes || [],
      });
    }
  }, [lead, isOpen, form, currentUser]);

  const leadSource = form.watch("leadSource");
  const currentServiceTypes = form.watch("serviceTypes");

  const getStatusOptions = () => {
    if (currentServiceTypes && currentServiceTypes.includes("training")) {
      return [
        { value: "new", label: "New" },
        { value: "not_connected", label: "Not Connected" },
        { value: "follow_up", label: "Follow Up" },
        { value: "ready_to_attend", label: "Ready to Attend" },
        { value: "attended", label: "Attended" },
      ];
    } else {
      return [
        { value: "new", label: "New" },
        { value: "not_connected", label: "Not Connected" },
        { value: "follow_up", label: "Follow Up" },
        { value: "interested", label: "Interested" },
        { value: "consultation_done", label: "Consultation Done" },
      ];
    }
  };
  
  const handleSubmit = async (data: FormValues) => {
    try {
      console.log('EditLeadDialog: Form submitted with data:', data);

      // Revert: Simple Total Investment conversion
      const numericAum = data.aum ? parseFloat(data.aum) : undefined;

      // Use the assignedTo value from the form (admin's selection)
      const finalAssignedTo = data.assignedTo || undefined;

      // Parse income as number
      const numericIncome = data.income ? parseFloat(data.income) : undefined;

      const updatedLead = {
        ...lead, // Spread existing lead data
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        city: data.city,
        leadSource: data.leadSource,
        referredBy: data.referredBy,
        company: data.company,
        // Revert: Include Total Investment if valid number
        aum: (numericAum && !isNaN(numericAum)) ? numericAum : undefined,
        assignedTo: finalAssignedTo,
        lead_status: data.lead_status, // Ensure lead_status is included
        status: data.status as TrainingLeadStatus | WealthLeadStatus,
        serviceTypes: data.serviceTypes || [], // Include updated service types
        // New optional fields
        income: (numericIncome && !isNaN(numericIncome)) ? numericIncome : undefined,
        profession: data.profession || undefined,
        hobbies: data.hobbies || undefined,
      };

      console.log('EditLeadDialog: Original lead:', lead);
      console.log('EditLeadDialog: Updated lead data:', updatedLead);

      // Wait for the update to complete
      await updateLead(updatedLead);

      console.log('EditLeadDialog: Update completed successfully');

      toast({
        title: "Lead updated",
        description: `${data.name}'s information has been updated.`,
      });

      try { sessionStorage.removeItem(`leadEditDraft:${lead.id}`); } catch {}
      onClose();
    } catch (error) {
      console.error('EditLeadDialog: Error updating lead:', error);
      toast({
        title: "Error",
        description: "Failed to update lead. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Lead</DialogTitle>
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
            
            {/* Conditionally render Total Investment field based on current serviceTypes */}
            {form.watch("serviceTypes")?.some(type => ["equity", "insurance", "mutual_funds", "PMS", "AIF"].includes(type)) && (
              <FormField
                control={form.control}
                name="aum"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Investment (Optional)</FormLabel>
                    <FormControl>
                      {/* Input type text matches schema string */}
                      <Input type="text" placeholder="Total Investment" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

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
              name="serviceTypes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Types</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      // Ensure field.value is always an array
                      const currentTypes = field.value || [];
                      if (!currentTypes.includes(value as ServiceType)) {
                        field.onChange([...currentTypes, value as ServiceType]);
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
                      {["training", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"]
                        .filter((type) => hasServiceTypeAccess(type as ServiceType))
                        .map((type) => (
                        <SelectItem key={type} value={type}>
                          {type === "PMS" ? "PMS" : type === "AIF" ? "AIF" : type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {field.value && field.value.map((type) => (
                      <div
                        key={type}
                        className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md text-sm"
                      >
                        <span>{type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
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

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                Save Changes
              </Button>
            </div>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
