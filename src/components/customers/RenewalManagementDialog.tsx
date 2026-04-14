import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useCRM } from "@/context/hooks";
import { Customer, RenewalStatus, RenewalHistory } from "@/types";
import { useToast } from "@/hooks/use-toast";

// Refactored form fields:
import { RenewalDatePicker } from "./renewal/RenewalDatePicker";
import { RenewalAmountInput } from "./renewal/RenewalAmountInput";
import { RenewalStatusSelect } from "./renewal/RenewalStatusSelect";
import { RenewalNotesTextarea } from "./renewal/RenewalNotesTextarea";

interface RenewalManagementDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
}

const formSchema = z.object({
  renewalDate: z.date({
    required_error: "Renewal date is required",
  }),
  amount: z.string().min(1, { message: "Amount is required" }),
  status: z.enum(["pending", "renewed", "cancelled", "expired"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

function RenewalManagementDialog({ isOpen, onClose, customer }: RenewalManagementDialogProps) {
  const { addRenewalHistory } = useCRM();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const defaultRenewalDate = React.useMemo(() =>
    customer.nextRenewal
      ? new Date(customer.nextRenewal)
      : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
    [customer.nextRenewal]
  );

  const lastRenewalAmount = customer.renewalHistory && customer.renewalHistory.length > 0
    ? customer.renewalHistory[customer.renewalHistory.length - 1].amount?.toString() || "0"
    : "0";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      renewalDate: defaultRenewalDate,
      amount: lastRenewalAmount,
      status: "pending",
      notes: "",
    },
  });

  // Update form values when customer changes or dialog opens
  React.useEffect(() => {
    if (customer && isOpen) {
      form.reset({
        renewalDate: defaultRenewalDate,
        amount: lastRenewalAmount,
        status: "pending",
        notes: "",
      });
    }
  }, [customer, isOpen, form, defaultRenewalDate, lastRenewalAmount]);

  const handleSubmit = async (data: FormValues) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Check if customer and customer.id exist
      if (!customer || !customer.id) {
        toast({
          title: "Error",
          description: "Customer information is missing. Please try again.",
          variant: "destructive",
        });
        return;
      }

      const amount = parseFloat(data.amount);

      if (isNaN(amount) || amount <= 0) {
        toast({
          title: "Invalid amount",
          description: "Please enter a valid amount greater than 0",
          variant: "destructive",
        });
        return;
      }

      const renewalHistoryEntry: RenewalHistory = {
        date: new Date(),
        amount,
        status: data.status as RenewalStatus,
        notes: data.notes || "",
        nextRenewalDate: data.renewalDate
      };

      // Add the renewal history entry (this will also update the customer's nextRenewal date)
      await addRenewalHistory(customer.id, renewalHistoryEntry);

      toast({
        title: "Renewal updated",
        description: `Renewal for ${customer.name} has been updated successfully.`,
      });

      // Close dialog (form will be reset in handleClose)
      handleClose();
    } catch (error) {
      console.error("Error updating renewal:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update renewal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    form.reset();
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Renewal for {customer.name}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <RenewalDatePicker control={form.control} />
            <RenewalAmountInput control={form.control} />
            <RenewalStatusSelect control={form.control} />
            <RenewalNotesTextarea control={form.control} />
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={handleClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export { RenewalManagementDialog };
export default RenewalManagementDialog;
