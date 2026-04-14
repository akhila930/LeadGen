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
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Star, Clock, CheckCircle, History } from "lucide-react";
import { Customer, ReviewHistory, ReviewStatus, ReviewType } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useCRM } from "@/context/hooks";
import { unifiedReviewService } from "@/services/unifiedReviewService";
import { cn } from "@/lib/utils";

interface UnifiedReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
  mode?: 'schedule' | 'complete' | 'history';
}

const formSchema = z.object({
  // Current review scheduling
  nextReview: z.date().optional(),
  reviewRemarks: z.string().optional(),
  
  // Review completion
  reviewType: z.enum(["regular", "follow_up", "annual", "quarterly", "special"]).default("regular"),
  reviewScore: z.number().min(1).max(5).optional(),
  actionItems: z.string().optional(),
  
  // Control flags
  createHistoryEntry: z.boolean().default(false),
  completeCurrentReview: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

export function UnifiedReviewDialog({ 
  isOpen, 
  onClose, 
  customer, 
  mode = 'schedule' 
}: UnifiedReviewDialogProps) {
  const { updateCustomer } = useCRM();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [selectedScore, setSelectedScore] = React.useState<number | undefined>();
  const [reviewHistory, setReviewHistory] = React.useState<ReviewHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState(mode === 'history' ? 'history' : 'current');

  // Force history tab when in history mode
  React.useEffect(() => {
    if (mode === 'history') {
      setActiveTab('history');
    }
  }, [mode]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nextReview: customer.nextReview ? new Date(customer.nextReview) : undefined,
      reviewRemarks: customer.reviewRemarks || "",
      reviewType: "regular",
      reviewScore: undefined,
      actionItems: "",
      createHistoryEntry: mode === 'complete', // Auto-check for complete mode
      completeCurrentReview: mode === 'complete', // Auto-check for complete mode
    },
  });

  // Load review history when dialog opens
  React.useEffect(() => {
    if (isOpen) {
      loadReviewHistory();
    }
  }, [isOpen, customer.id]);

  const loadReviewHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const history = await unifiedReviewService.getReviewHistory(customer.id);
      setReviewHistory(history);
    } catch (error) {
      console.error('Error loading review history:', error);
      toast({
        title: "Error",
        description: "Failed to load review history",
        variant: "destructive",
      });
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSubmit = async (data: FormValues) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      console.log("Unified review submission:", data);

      if (data.completeCurrentReview) {
        // Complete current review and set next one
        await unifiedReviewService.completeReview(customer.id, {
          reviewRemarks: data.reviewRemarks,
          nextReviewDate: data.nextReview,
          reviewType: data.reviewType,
          reviewScore: data.reviewScore,
          actionItems: data.actionItems,
        });

        toast({
          title: "Review completed",
          description: "Review has been completed and history entry created.",
        });
      } else if (data.createHistoryEntry) {
        // Add history entry without completing current review
        await unifiedReviewService.addHistoryEntry(customer.id, {
          reviewDate: new Date(),
          reviewRemarks: data.reviewRemarks,
          nextReviewDate: data.nextReview,
          reviewStatus: "completed",
          reviewType: data.reviewType,
          reviewScore: data.reviewScore,
          actionItems: data.actionItems,
        });

        // Also update current review if provided
        if (data.nextReview || data.reviewRemarks) {
          await unifiedReviewService.scheduleReview(customer.id, {
            nextReview: data.nextReview!,
            reviewRemarks: data.reviewRemarks,
          });
        }

        toast({
          title: "Review entry added",
          description: "Review history entry has been added successfully.",
        });
      } else {
        // Just schedule/update current review
        if (data.nextReview || data.reviewRemarks) {
          await unifiedReviewService.scheduleReview(customer.id, {
            nextReview: data.nextReview!,
            reviewRemarks: data.reviewRemarks,
          });

          toast({
            title: "Review scheduled",
            description: "Customer review has been scheduled successfully.",
          });
        }
      }

      // Refresh customer data in context
      await updateCustomer({
        id: customer.id,
        nextReview: data.nextReview,
        reviewRemarks: data.reviewRemarks,
      });

      // Reload history
      await loadReviewHistory();

      form.reset();
      onClose();
    } catch (error) {
      console.error("Error in unified review submission:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update review",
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'scheduled':
        return <Clock className="h-4 w-4 text-blue-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const renderHistoryEntry = (review: ReviewHistory) => (
    <div key={review.id} className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getStatusIcon(review.reviewStatus)}
          <span className="font-medium">
            {format(new Date(review.reviewDate), 'MMM dd, yyyy')}
          </span>
          <Badge variant="outline">{review.reviewType}</Badge>
        </div>
        {review.reviewScore && (
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= review.reviewScore! 
                    ? 'fill-yellow-400 text-yellow-400' 
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>
      
      {review.reviewRemarks && (
        <p className="text-sm text-muted-foreground">{review.reviewRemarks}</p>
      )}
      
      {review.actionItems && (
        <div className="text-sm">
          <span className="font-medium">Action Items: </span>
          <span className="text-muted-foreground">{review.actionItems}</span>
        </div>
      )}
      
      {review.nextReviewDate && (
        <div className="text-sm">
          <span className="font-medium">Next Review: </span>
          <span className="text-muted-foreground">
            {format(new Date(review.nextReviewDate), 'MMM dd, yyyy')}
          </span>
        </div>
      )}
      
      <div className="text-xs text-muted-foreground">
        By {review.createdByName || 'Unknown'} • {format(new Date(review.createdAt), 'MMM dd, yyyy HH:mm')}
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            {mode === 'schedule' && `Schedule Review - ${customer.name}`}
            {mode === 'complete' && `Complete Review - ${customer.name}`}
            {mode === 'history' && `Review History - ${customer.name}`}
            {!mode && `Review Management - ${customer.name}`}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 overflow-hidden">
          {mode === 'history' ? (
            // History mode: Only show history tab
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="history">Review History</TabsTrigger>
            </TabsList>
          ) : mode === 'schedule' || mode === 'complete' ? (
            // Schedule/Complete modes: Show only their specific tab
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="current">
                {mode === 'schedule' && 'Schedule Review'}
                {mode === 'complete' && 'Complete Review'}
              </TabsTrigger>
            </TabsList>
          ) : (
            // General mode: Show both tabs
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="current">Current Review</TabsTrigger>
              <TabsTrigger value="history">Review History</TabsTrigger>
            </TabsList>
          )}

          {mode !== 'history' && (
            <TabsContent value="current" className="space-y-4 flex-1 overflow-y-auto px-1">
              <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pb-4">
                {/* Current Review Status */}
                {customer.nextReview && (
                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Current Scheduled Review</h4>
                    <p className="text-sm text-muted-foreground">
                      <strong>Date:</strong> {format(new Date(customer.nextReview), 'MMMM dd, yyyy')}
                    </p>
                    {customer.reviewRemarks && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Notes:</strong> {customer.reviewRemarks}
                      </p>
                    )}
                  </div>
                )}

                {/* Review Scheduling */}
                <div className="grid grid-cols-2 gap-4">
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

                {/* Only show rating and action items for complete mode or general mode */}
                {mode !== 'schedule' && (
                  <>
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
                  </>
                )}

                {/* Control Options - Different based on mode */}
                <div className="space-y-3 p-4 bg-muted rounded-lg">
                  <h4 className="font-medium">
                    {mode === 'schedule' && 'Schedule Options'}
                    {mode === 'complete' && 'Complete Review'}
                    {!mode && 'Review Actions'}
                  </h4>

                  {mode === 'schedule' && (
                    <div className="text-sm text-muted-foreground">
                      Set or update the next review date and notes for this customer.
                    </div>
                  )}

                  {mode === 'complete' && (
                    <>
                      <div className="text-sm text-muted-foreground">
                        Complete the current review and create a history entry with your notes and rating.
                      </div>
                      <FormField
                        control={form.control}
                        name="completeCurrentReview"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={true} // Always checked in complete mode
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Complete Current Review</FormLabel>
                              <p className="text-sm text-muted-foreground">
                                Mark the current review as completed and create a history entry
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="createHistoryEntry"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={true} // Always checked in complete mode
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Add to History</FormLabel>
                              <p className="text-sm text-muted-foreground">
                                Create a history entry for this review interaction
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                    </>
                  )}

                  {!mode && (
                    <>
                      <FormField
                        control={form.control}
                        name="completeCurrentReview"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Complete Current Review</FormLabel>
                              <p className="text-sm text-muted-foreground">
                                Mark the current review as completed and create a history entry
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="createHistoryEntry"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Add to History</FormLabel>
                              <p className="text-sm text-muted-foreground">
                                Create a history entry for this review interaction
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" type="button" onClick={handleClose} disabled={isSubmitting}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." :
                      mode === 'schedule' ? "Schedule Review" :
                      mode === 'complete' ? "Complete Review" :
                      "Save Review"
                    }
                  </Button>
                </div>
              </form>
              </Form>
            </TabsContent>
          )}

          <TabsContent value="history" className="space-y-4 flex-1 overflow-y-auto px-1 pb-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Review History</h3>
              {mode !== 'history' && mode !== 'schedule' && mode !== 'complete' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab('current')}
                >
                  Add New Review
                </Button>
              )}
            </div>

            {isLoadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-muted-foreground">Loading review history...</div>
              </div>
            ) : reviewHistory.length === 0 ? (
              <div className="text-center py-8">
                <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No review history found for this customer.</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setActiveTab('current')}
                >
                  Create First Review
                </Button>
              </div>
            ) : (
              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {reviewHistory.map(renderHistoryEntry)}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
