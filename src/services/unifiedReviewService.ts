import { ReviewHistory, ReviewStatus, ReviewType, Customer } from '@/types';
import { reviewHistoryService } from './reviewHistoryService';
import { supabase } from '@/lib/supabase/config';

export interface UnifiedReviewData {
  // Current review state (stored in customers table)
  nextReview?: Date;
  reviewRemarks?: string;
  
  // Historical review data (stored in review_history table)
  reviewDate?: Date;
  reviewStatus?: ReviewStatus;
  reviewType?: ReviewType;
  reviewScore?: number;
  actionItems?: string;
  
  // Control flags
  createHistoryEntry?: boolean;
  updateCustomerReview?: boolean;
}

export interface ReviewSummary {
  customer: Customer;
  currentReview: {
    nextReview?: Date;
    reviewRemarks?: string;
  };
  history: ReviewHistory[];
  stats: {
    totalReviews: number;
    averageScore: number;
    lastReviewDate?: Date;
    reviewFrequency: number; // days between reviews
  };
}

/**
 * Unified Review Service - Single point for all review operations
 * Manages both customer table review fields and review history table
 */
class UnifiedReviewService {
  
  /**
   * Get complete review information for a customer
   */
  async getCustomerReviewSummary(customerId: string): Promise<ReviewSummary> {
    try {
      // Get customer current review state
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('*, assigned_user:assigned_to(name), created_user:created_by(name)')
        .eq('id', customerId)
        .single();

      if (customerError) throw customerError;

      // Get review history
      const history = await reviewHistoryService.getCustomerReviewHistory(customerId);

      // Calculate stats
      const totalReviews = history.length;
      const completedReviews = history.filter(r => r.reviewStatus === 'completed');
      const averageScore = completedReviews.length > 0 
        ? completedReviews
            .filter(r => r.reviewScore)
            .reduce((sum, r) => sum + (r.reviewScore || 0), 0) / 
          completedReviews.filter(r => r.reviewScore).length
        : 0;

      const lastReviewDate = history.length > 0 ? history[0].reviewDate : undefined;
      
      // Calculate review frequency (average days between reviews)
      let reviewFrequency = 0;
      if (history.length > 1) {
        const sortedHistory = [...history].sort((a, b) => 
          new Date(a.reviewDate).getTime() - new Date(b.reviewDate).getTime()
        );
        let totalDays = 0;
        for (let i = 1; i < sortedHistory.length; i++) {
          const daysDiff = Math.floor(
            (new Date(sortedHistory[i].reviewDate).getTime() - 
             new Date(sortedHistory[i-1].reviewDate).getTime()) / 
            (1000 * 60 * 60 * 24)
          );
          totalDays += daysDiff;
        }
        reviewFrequency = Math.round(totalDays / (sortedHistory.length - 1));
      }

      return {
        customer: {
          id: customerData.id,
          name: customerData.name,
          email: customerData.email,
          mobile: customerData.mobile,
          city: customerData.city,
          serviceTypes: [], // Will be populated by the calling function
          status: customerData.status,
          assignedTo: customerData.assigned_to,
          startDate: new Date(customerData.start_date),
          createdAt: new Date(customerData.created_at),
          createdBy: customerData.created_by,
          nextReview: customerData.next_review ? new Date(customerData.next_review) : undefined,
          reviewRemarks: customerData.review_remarks,
        } as Customer,
        currentReview: {
          nextReview: customerData.next_review ? new Date(customerData.next_review) : undefined,
          reviewRemarks: customerData.review_remarks,
        },
        history,
        stats: {
          totalReviews,
          averageScore: Math.round(averageScore * 10) / 10,
          lastReviewDate,
          reviewFrequency,
        },
      };
    } catch (error) {
      console.error('Error getting customer review summary:', error);
      throw error;
    }
  }

  /**
   * Unified review update - handles both current state and history
   */
  async updateCustomerReview(customerId: string, data: UnifiedReviewData): Promise<void> {
    try {
      console.log('Unified review update:', customerId, data);

      // Update customer table if requested
      if (data.updateCustomerReview !== false) {
        const customerUpdates: any = {};

        if (data.nextReview !== undefined) {
          customerUpdates.next_review = data.nextReview?.toISOString() || null;
        }

        if (data.reviewRemarks !== undefined) {
          customerUpdates.review_remarks = data.reviewRemarks || null;
        }

        if (Object.keys(customerUpdates).length > 0) {
          const { error: updateError } = await supabase
            .from('customers')
            .update(customerUpdates)
            .eq('id', customerId);

          if (updateError) throw updateError;
        }
      }

      // Create history entry if requested
      if (data.createHistoryEntry && data.reviewDate) {
        await reviewHistoryService.addReviewHistoryEntry({
          customerId,
          reviewDate: data.reviewDate,
          reviewRemarks: data.reviewRemarks,
          nextReviewDate: data.nextReview,
          reviewStatus: data.reviewStatus || 'completed',
          reviewType: data.reviewType || 'regular',
          reviewScore: data.reviewScore,
          actionItems: data.actionItems,
        });
      }
    } catch (error) {
      console.error('Error in unified review update:', error);
      throw error;
    }
  }

  /**
   * Complete a review - creates history entry and updates next review
   */
  async completeReview(customerId: string, data: {
    reviewRemarks?: string;
    nextReviewDate?: Date;
    reviewType?: ReviewType;
    reviewScore?: number;
    actionItems?: string;
  }): Promise<void> {
    await this.updateCustomerReview(customerId, {
      nextReview: data.nextReviewDate,
      reviewRemarks: data.reviewRemarks,
      reviewDate: new Date(),
      reviewStatus: 'completed',
      reviewType: data.reviewType || 'regular',
      reviewScore: data.reviewScore,
      actionItems: data.actionItems,
      createHistoryEntry: true,
      updateCustomerReview: true,
    });
  }

  /**
   * Schedule a review - only updates customer table
   */
  async scheduleReview(customerId: string, data: {
    nextReview: Date;
    reviewRemarks?: string;
  }): Promise<void> {
    await this.updateCustomerReview(customerId, {
      nextReview: data.nextReview,
      reviewRemarks: data.reviewRemarks,
      updateCustomerReview: true,
      createHistoryEntry: false,
    });
  }

  /**
   * Cancel/Delete a scheduled review
   */
  async cancelScheduledReview(customerId: string): Promise<void> {
    await this.updateCustomerReview(customerId, {
      nextReview: undefined,
      reviewRemarks: undefined,
      updateCustomerReview: true,
      createHistoryEntry: false,
    });
  }

  /**
   * Set initial review when creating customer
   */
  async setInitialReview(customerId: string, data: {
    nextReview?: Date;
    reviewRemarks?: string;
  }): Promise<void> {
    if (data.nextReview || data.reviewRemarks) {
      await this.scheduleReview(customerId, {
        nextReview: data.nextReview!,
        reviewRemarks: data.reviewRemarks,
      });
    }
  }

  /**
   * Get review history for a customer
   */
  async getReviewHistory(customerId: string): Promise<ReviewHistory[]> {
    return reviewHistoryService.getCustomerReviewHistory(customerId);
  }

  /**
   * Add a historical review entry
   */
  async addHistoryEntry(customerId: string, data: {
    reviewDate: Date;
    reviewRemarks?: string;
    nextReviewDate?: Date;
    reviewStatus: ReviewStatus;
    reviewType: ReviewType;
    reviewScore?: number;
    actionItems?: string;
  }): Promise<ReviewHistory> {
    return reviewHistoryService.addReviewHistoryEntry({
      customerId,
      ...data,
    });
  }

  /**
   * Delete a review history entry
   */
  async deleteHistoryEntry(reviewId: string): Promise<void> {
    return reviewHistoryService.deleteReviewHistoryEntry(reviewId);
  }

  /**
   * Get review statistics for dashboard
   */
  async getReviewStats(customerIds: string[]) {
    const stats = {
      totalCustomers: customerIds.length,
      customersWithReviews: 0,
      upcomingReviews: 0,
      overdueReviews: 0,
      averageScore: 0,
      totalHistoryEntries: 0,
    };

    const now = new Date();
    let totalScores = 0;
    let scoreCount = 0;

    for (const customerId of customerIds) {
      try {
        const summary = await this.getCustomerReviewSummary(customerId);
        
        if (summary.currentReview.nextReview) {
          stats.customersWithReviews++;
          
          const reviewDate = new Date(summary.currentReview.nextReview);
          const daysUntilReview = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysUntilReview < 0) {
            stats.overdueReviews++;
          } else if (daysUntilReview <= 30) {
            stats.upcomingReviews++;
          }
        }

        stats.totalHistoryEntries += summary.history.length;
        
        if (summary.stats.averageScore > 0) {
          totalScores += summary.stats.averageScore;
          scoreCount++;
        }
      } catch (error) {
        console.error(`Error getting stats for customer ${customerId}:`, error);
      }
    }

    stats.averageScore = scoreCount > 0 ? Math.round((totalScores / scoreCount) * 10) / 10 : 0;

    return stats;
  }
}

export const unifiedReviewService = new UnifiedReviewService();
