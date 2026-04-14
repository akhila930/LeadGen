import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { useCRM } from "@/context/hooks";
import { Customer } from "@/types";
import { reviewHistoryService } from "@/services/reviewHistoryService";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ManageReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
}

const formSchema = z.object({
  nextReview: z.date().optional(),
  reviewRemarks: z.string().optional(),
  reviewType: z.enum(["regular", "follow_up", "annual", "quarterly", "special"]).default("regular"),
  reviewScore: z.number().min(1).max(5).optional(),
  actionItems: z.string().optional(),
  createHistoryEntry: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

export function ManageReviewDialog({ isOpen, onClose, customer }: ManageReviewDialogProps) {
  const { updateCustomer } = useCRM();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nextReview: customer.nextReview ? new Date(customer.nextReview) : undefined,
      reviewRemarks: customer.reviewRemarks || "",
      reviewType: "regular",
      reviewScore: undefined,
      actionItems: "",
      createHistoryEntry: false,
    },
  });

  const handleSubmit = async (data: FormValues) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      console.log("Submitting review data:", data);

      // Adjust the date to preserve the selected day
      const adjustedDate = data.nextReview ? new Date(data.nextReview.setHours(12, 0, 0, 0)) : undefined;

      // Update customer review details
      await updateCustomer({
        id: customer.id,
        nextReview: adjustedDate,
        reviewRemarks: data.reviewRemarks,
      });

      // If user wants to create a history entry, add it
      if (data.createHistoryEntry) {
        try {
          await reviewHistoryService.addReviewHistoryEntry({
            customerId: customer.id,
            reviewDate: new Date(), // Current date as review completion date
            reviewRemarks: data.reviewRemarks,
            nextReviewDate: adjustedDate,
            reviewStatus: "completed",
            reviewType: data.reviewType,
            reviewScore: data.reviewScore,
            actionItems: data.actionItems,
          });

          toast({
            title: "Review updated",
            description: "Customer review details and history entry have been created successfully.",
          });
        } catch (historyError) {
          console.error("Error creating review history:", historyError);
          // Still show success for the main update, but warn about history
          toast({
            title: "Review updated",
            description: "Customer review details updated, but failed to create history entry.",
            variant: "default",
          });
        }
      } else {
        toast({
          title: "Review updated",
          description: "Customer review details have been updated successfully.",
        });
      }

      form.reset();
      onClose();
    } catch (error) {
      console.error("Error updating review:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update review details",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Review</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nextReview"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Next Review Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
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
                    <Input placeholder="Enter review remarks" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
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