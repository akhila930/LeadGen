import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, Star } from "lucide-react";
import { Customer, ReviewHistory, ReviewStatus, ReviewType } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useCRM } from "@/context/hooks";
import { reviewHistoryService } from "@/services/reviewHistoryService";
import { cn } from "@/lib/utils";

interface AddReviewHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
  onReviewAdded: (review: ReviewHistory) => void;
}

const formSchema = z.object({
  reviewDate: z.date({
    required_error: "Review date is required",
  }),
  reviewRemarks: z.string().optional(),
  nextReviewDate: z.date().optional(),
  reviewStatus: z.enum(["completed", "scheduled", "cancelled", "postponed"]),
  reviewType: z.enum(["regular", "follow_up", "annual", "quarterly", "special"]),
  reviewScore: z.number().min(1).max(5).optional(),
  actionItems: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function AddReviewHistoryDialog({ 
  isOpen, 
  onClose, 
  customer, 
  onReviewAdded 
}: AddReviewHistoryDialogProps) {
  const { currentUser } = useCRM();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [selectedScore, setSelectedScore] = React.useState<number | undefined>();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reviewDate: new Date(),
      reviewRemarks: "",
      reviewStatus: "completed",
      reviewType: "regular",
      actionItems: "",
    },
  });

  const handleSubmit = async (data: FormValues) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      console.log("Submitting review history:", data);

      const newReview = await reviewHistoryService.addReviewHistoryEntry({
        customerId: customer.id,
        reviewDate: data.reviewDate,
        reviewRemarks: data.reviewRemarks,
        nextReviewDate: data.nextReviewDate,
        reviewStatus: data.reviewStatus,
        reviewType: data.reviewType,
        reviewScore: data.reviewScore,
        actionItems: data.actionItems,
      });

      // Call the callback to add the review to the parent component
      onReviewAdded(newReview);

      toast({
        title: "Review added",
        description: "Review history entry has been added successfully.",
      });

      form.reset();
      onClose();
    } catch (error) {
      console.error("Error adding review history:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add review history",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    form.reset();
    setSelectedScore(undefined);
    onClose();
  };

  const renderStarRating = () => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => {
              setSelectedScore(star);
              form.setValue('reviewScore', star);
            }}
            className="focus:outline-none"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                star <= (selectedScore || 0)
                  ? 'fill-yellow-400 text-yellow-400 hover:fill-yellow-500 hover:text-yellow-500'
                  : 'text-gray-300 hover:text-yellow-300'
              }`}
            />
          </button>
        ))}
        {selectedScore && (
          <button
            type="button"
            onClick={() => {
              setSelectedScore(undefined);
              form.setValue('reviewScore', undefined);
            }}
            className="ml-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Review History</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="reviewDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Review Date</FormLabel>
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
                name="nextReviewDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Next Review Date (Optional)</FormLabel>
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="reviewStatus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Review Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="postponed">Postponed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reviewType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Review Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="regular">Regular</SelectItem>
                        <SelectItem value="follow_up">Follow-up</SelectItem>
                        <SelectItem value="annual">Annual</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="special">Special</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="reviewScore"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Review Score (Optional)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {renderStarRating()}
                      <p className="text-sm text-muted-foreground">
                        Rate the customer interaction from 1 to 5 stars
                      </p>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reviewRemarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Review Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter review notes and observations..."
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="actionItems"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Action Items (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter any action items or follow-up tasks..."
                      className="min-h-[80px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={handleClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add Review"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
