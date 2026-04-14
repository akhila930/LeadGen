import { ReviewHistory, ReviewStatus, ReviewType } from '@/types';
import { supabase } from '@/lib/supabase/config';

export interface CreateReviewHistoryData {
  customerId: string;
  reviewDate: Date;
  reviewRemarks?: string;
  nextReviewDate?: Date;
  reviewStatus: ReviewStatus;
  reviewType: ReviewType;
  reviewScore?: number;
  actionItems?: string;
}

export interface UpdateReviewHistoryData {
  reviewRemarks?: string;
  nextReviewDate?: Date;
  reviewStatus?: ReviewStatus;
  reviewType?: ReviewType;
  reviewScore?: number;
  actionItems?: string;
}

/**
 * Get review history for a specific customer
 */
export const getCustomerReviewHistory = async (customerId: string): Promise<ReviewHistory[]> => {
  try {
    console.log('Fetching review history for customer:', customerId);

    const { data, error } = await supabase
      .rpc('get_customer_review_history', { customer_uuid: customerId });

    if (error) {
      console.error('Error fetching review history:', error);
      throw error;
    }

    // Transform the data to match frontend expectations
    const reviewHistory: ReviewHistory[] = (data || []).map((item: any) => ({
      id: item.id,
      customerId: item.customer_id,
      reviewDate: new Date(item.review_date),
      reviewRemarks: item.review_remarks,
      nextReviewDate: item.next_review_date ? new Date(item.next_review_date) : undefined,
      reviewStatus: item.review_status as ReviewStatus,
      reviewType: item.review_type as ReviewType,
      reviewScore: item.review_score,
      actionItems: item.action_items,
      createdBy: item.created_by,
      createdByName: item.created_by_name,
      createdAt: new Date(item.created_at),
      updatedAt: new Date(item.updated_at),
    }));

    return reviewHistory;
  } catch (error) {
    console.error('Error in getCustomerReviewHistory:', error);
    throw error;
  }
};

/**
 * Add a new review history entry
 */
export const addReviewHistoryEntry = async (data: CreateReviewHistoryData): Promise<ReviewHistory> => {
  try {
    console.log('Adding review history entry:', data);

    const { data: result, error } = await supabase
      .rpc('add_review_history_entry', {
        customer_uuid: data.customerId,
        review_date_param: data.reviewDate.toISOString(),
        review_remarks_param: data.reviewRemarks || null,
        next_review_date_param: data.nextReviewDate?.toISOString() || null,
        review_status_param: data.reviewStatus,
        review_type_param: data.reviewType,
        review_score_param: data.reviewScore || null,
        action_items_param: data.actionItems || null,
      });

    if (error) {
      console.error('Error adding review history:', error);
      throw error;
    }

    // Fetch the newly created review to return complete data
    const reviewHistory = await getCustomerReviewHistory(data.customerId);
    const newReview = reviewHistory.find(r => r.id === result);

    if (!newReview) {
      throw new Error('Failed to retrieve newly created review history entry');
    }

    return newReview;
  } catch (error) {
    console.error('Error in addReviewHistoryEntry:', error);
    throw error;
  }
};

/**
 * Update an existing review history entry
 */
export const updateReviewHistoryEntry = async (
  reviewId: string, 
  data: UpdateReviewHistoryData
): Promise<ReviewHistory> => {
  try {
    console.log('Updating review history entry:', reviewId, data);

    const { data: result, error } = await supabaseApiService.supabase
      .from('review_history')
      .update({
        review_remarks: data.reviewRemarks,
        next_review_date: data.nextReviewDate?.toISOString(),
        review_status: data.reviewStatus,
        review_type: data.reviewType,
        review_score: data.reviewScore,
        action_items: data.actionItems,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .select(`
        *,
        created_user:created_by (id, name)
      `)
      .single();

    if (error) {
      console.error('Error updating review history:', error);
      throw error;
    }

    // Transform the response
    const updatedReview: ReviewHistory = {
      id: result.id,
      customerId: result.customer_id,
      reviewDate: new Date(result.review_date),
      reviewRemarks: result.review_remarks,
      nextReviewDate: result.next_review_date ? new Date(result.next_review_date) : undefined,
      reviewStatus: result.review_status as ReviewStatus,
      reviewType: result.review_type as ReviewType,
      reviewScore: result.review_score,
      actionItems: result.action_items,
      createdBy: result.created_by,
      createdByName: result.created_user?.name,
      createdAt: new Date(result.created_at),
      updatedAt: new Date(result.updated_at),
    };

    return updatedReview;
  } catch (error) {
    console.error('Error in updateReviewHistoryEntry:', error);
    throw error;
  }
};

/**
 * Delete a review history entry
 */
export const deleteReviewHistoryEntry = async (reviewId: string): Promise<void> => {
  try {
    console.log('Deleting review history entry:', reviewId);

    const { error } = await supabase
      .from('review_history')
      .delete()
      .eq('id', reviewId);

    if (error) {
      console.error('Error deleting review history:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in deleteReviewHistoryEntry:', error);
    throw error;
  }
};

/**
 * Get review statistics for a customer
 */
export const getCustomerReviewStats = async (customerId: string) => {
  try {
    const reviewHistory = await getCustomerReviewHistory(customerId);
    
    const totalReviews = reviewHistory.length;
    const completedReviews = reviewHistory.filter(r => r.reviewStatus === 'completed').length;
    const averageScore = reviewHistory
      .filter(r => r.reviewScore)
      .reduce((sum, r) => sum + (r.reviewScore || 0), 0) / 
      reviewHistory.filter(r => r.reviewScore).length || 0;
    
    const lastReview = reviewHistory.length > 0 ? reviewHistory[0] : null;
    
    return {
      totalReviews,
      completedReviews,
      averageScore: Math.round(averageScore * 10) / 10,
      lastReview,
      reviewHistory,
    };
  } catch (error) {
    console.error('Error in getCustomerReviewStats:', error);
    throw error;
  }
};

export const reviewHistoryService = {
  getCustomerReviewHistory,
  addReviewHistoryEntry,
  updateReviewHistoryEntry,
  deleteReviewHistoryEntry,
  getCustomerReviewStats,
};
