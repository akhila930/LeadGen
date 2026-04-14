import * as React from "react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  Clock, 
  User, 
  MessageSquare, 
  Star, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Trash2,
  Plus
} from "lucide-react";
import { Customer, ReviewHistory } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useCRM } from "@/context/hooks";
import { reviewHistoryService } from "@/services/reviewHistoryService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AddReviewHistoryDialog } from "./AddReviewHistoryDialog";

interface ReviewHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
}

export function ReviewHistoryDialog({ isOpen, onClose, customer }: ReviewHistoryDialogProps) {
  const { toast } = useToast();
  const { currentUser } = useCRM();
  const [reviewHistory, setReviewHistory] = React.useState<ReviewHistory[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [reviewToDelete, setReviewToDelete] = React.useState<ReviewHistory | null>(null);
  const [addReviewDialogOpen, setAddReviewDialogOpen] = React.useState(false);

  // Fetch review history when dialog opens
  React.useEffect(() => {
    if (isOpen && customer.id) {
      fetchReviewHistory();
    }
  }, [isOpen, customer.id]);

  const fetchReviewHistory = async () => {
    setIsLoading(true);
    try {
      const history = await reviewHistoryService.getCustomerReviewHistory(customer.id);
      setReviewHistory(history);
    } catch (error) {
      console.error('Error fetching review history:', error);
      toast({
        title: "Error",
        description: "Failed to fetch review history",
        variant: "destructive",
      });
      // Fallback to customer.reviewHistory if available
      setReviewHistory(customer.reviewHistory || []);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteReview = async (review: ReviewHistory) => {
    setReviewToDelete(review);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteReview = async () => {
    if (!reviewToDelete) return;

    try {
      await reviewHistoryService.deleteReviewHistoryEntry(reviewToDelete.id);

      // Remove from local state
      setReviewHistory(prev => prev.filter(r => r.id !== reviewToDelete.id));

      toast({
        title: "Review deleted",
        description: "Review history entry has been deleted successfully.",
      });
    } catch (error) {
      console.error('Error deleting review:', error);
      toast({
        title: "Error",
        description: "Failed to delete review history entry",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setReviewToDelete(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'scheduled':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'postponed':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'scheduled':
        return 'secondary';
      case 'cancelled':
        return 'destructive';
      case 'postponed':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const renderStars = (score?: number) => {
    if (!score) return null;
    
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= score 
                ? 'fill-yellow-400 text-yellow-400' 
                : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-sm text-muted-foreground ml-1">({score}/5)</span>
      </div>
    );
  };

  const canDeleteReview = (review: ReviewHistory) => {
    // Users can delete their own reviews or developers can delete any
    return currentUser?.role === 'developer' || review.createdBy === currentUser?.id;
  };

  const handleAddReview = () => {
    setAddReviewDialogOpen(true);
  };

  const handleReviewAdded = (newReview: ReviewHistory) => {
    setReviewHistory(prev => [newReview, ...prev]);
    setAddReviewDialogOpen(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Review History - {customer.name}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Complete history of customer reviews and interactions
            </p>
            <Button onClick={handleAddReview} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Review
            </Button>
          </div>

          <ScrollArea className="h-[500px] pr-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-muted-foreground">Loading review history...</div>
              </div>
            ) : reviewHistory.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-8">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-center">
                    No review history found for this customer.
                  </p>
                  <Button 
                    onClick={handleAddReview} 
                    variant="outline" 
                    className="mt-4"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Review
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {reviewHistory.map((review, index) => (
                  <Card key={review.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(review.reviewStatus)}
                          <div>
                            <CardTitle className="text-lg">
                              {format(new Date(review.reviewDate), 'MMMM dd, yyyy')}
                            </CardTitle>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant={getStatusBadgeVariant(review.reviewStatus)}>
                                {review.reviewStatus}
                              </Badge>
                              <Badge variant="outline">
                                {review.reviewType}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {renderStars(review.reviewScore)}
                          {canDeleteReview(review) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteReview(review)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {review.reviewRemarks && (
                        <div className="flex items-start gap-2">
                          <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm font-medium">Review Notes:</p>
                            <p className="text-sm text-muted-foreground">{review.reviewRemarks}</p>
                          </div>
                        </div>
                      )}
                      
                      {review.actionItems && (
                        <div className="flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm font-medium">Action Items:</p>
                            <p className="text-sm text-muted-foreground">{review.actionItems}</p>
                          </div>
                        </div>
                      )}
                      
                      {review.nextReviewDate && (
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <p className="text-sm">
                            <span className="font-medium">Next Review:</span>{' '}
                            {format(new Date(review.nextReviewDate), 'MMMM dd, yyyy')}
                          </p>
                        </div>
                      )}
                      
                      <Separator />
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          <span>
                            Reviewed by {review.createdByName || 'Unknown'}
                          </span>
                        </div>
                        <span>
                          {format(new Date(review.createdAt), 'MMM dd, yyyy HH:mm')}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review History</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this review history entry? This action cannot be undone.
              {reviewToDelete && (
                <div className="mt-2 p-2 bg-muted rounded text-sm">
                  <strong>Review Date:</strong> {format(new Date(reviewToDelete.reviewDate), 'MMMM dd, yyyy')}
                  <br />
                  <strong>Status:</strong> {reviewToDelete.reviewStatus}
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteReview}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Review Dialog */}
      {addReviewDialogOpen && (
        <AddReviewHistoryDialog
          isOpen={addReviewDialogOpen}
          onClose={() => setAddReviewDialogOpen(false)}
          customer={customer}
          onReviewAdded={handleReviewAdded}
        />
      )}
    </>
  );
}
