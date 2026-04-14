import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { StepDatePicker } from "@/components/ui/step-date-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { useCRM } from "@/context/hooks";
import { Lead, ServiceType, PaymentType } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { requiresPaymentFields } from "@/lib/serviceTypes";

interface ConvertToCustomerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead;
}

const formSchema = z.object({
  batchNo: z.string().optional(),
  startDate: z.date(),
  paymentType: z.enum(["full_payment", "installment"]).optional(),
  dob: z.date().optional(),
  address: z.string().optional(),
  welcomeEmail: z.boolean().default(false),
  community: z.boolean().default(false),
  calls: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

export function ConvertToCustomerDialog({ isOpen, onClose, lead }: ConvertToCustomerDialogProps) {
  const { convertLeadToCustomer } = useCRM();
  const { toast } = useToast();

  // Check if this lead's service type requires payment fields
  const leadServiceTypes = lead.serviceTypes || [lead.serviceType as ServiceType];
  const showPaymentFields = requiresPaymentFields(leadServiceTypes);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      batchNo: "",
      startDate: new Date(),
      paymentType: showPaymentFields ? "full_payment" : undefined,
      dob: undefined,
      address: "",
      welcomeEmail: false,
      community: false,
      calls: false,
    },
  });
  
  const handleSubmit = async (data: FormValues) => {
    try {
      const result = await convertLeadToCustomer(lead.id);

      if (result) {
        toast({
          title: "Lead converted",
          description: `${lead.name} has been converted to a customer.`,
        });
      } else {
        toast({
          title: "Conversion failed",
          description: `Failed to convert ${lead.name} to customer.`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Conversion error:", error);
      toast({
        title: "Conversion failed",
        description: `Error converting ${lead.name} to customer.`,
        variant: "destructive",
      });
    }

    form.reset();
    onClose();
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Convert Lead to Customer</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pb-4">
            <div className="space-y-1 mb-4">
              <h4 className="font-medium">Lead Information</h4>
              <p className="text-sm text-muted-foreground">Name: {lead.name}</p>
              <p className="text-sm text-muted-foreground">Email: {lead.email}</p>
              <p className="text-sm text-muted-foreground">Service: {lead.serviceType}</p>
            </div>
            
            <FormField
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Start Date</FormLabel>
                  <StepDatePicker date={field.value} setDate={field.onChange} />
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {lead.serviceType === "training" && (
              <FormField
                control={form.control}
                name="batchNo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch No</FormLabel>
                    <FormControl>
                      <Input placeholder="Batch number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {showPaymentFields && (
              <FormField
                control={form.control}
                name="paymentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="full_payment">Full Payment</SelectItem>
                        <SelectItem value="installment">Installment</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="dob"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date of Birth (Optional)</FormLabel>
                  <StepDatePicker date={field.value} setDate={field.onChange} />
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
                    <Input placeholder="Full address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Engagement Status</h4>
              <div className="grid grid-cols-1 gap-2">
                <FormField
                  control={form.control}
                  name="welcomeEmail"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Welcome Email Sent</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="community"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Added to Community</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="calls"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Introduction Call Completed</FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                Convert to Customer
              </Button>
            </div>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
