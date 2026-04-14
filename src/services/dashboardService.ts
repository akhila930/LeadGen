import { api } from './api'; // Corrected relative path
import { UserPermissions, ServiceType } from '../types'; // Import necessary types
import {
  customerHasPaidServices,
  filterPaidServiceTypes,
  filterFreeServiceTypes
} from '@/lib/serviceTypes';

// Define the expected structure of the summary data from the backend
interface AdminMetrics {
    totalLeads: number;
    totalCustomers: number;
    pendingRenewals: number;
    conversionRate: number;
    paidServiceCustomers: number;
    freeServiceCustomers: number;
    totalRevenue: number;
}

export interface AdminDashboardSummary {
    adminId: string;
    adminName: string;
    metrics: AdminMetrics;
}

/**
 * Fetches the admin dashboard summary data (metrics per admin).
 * Requires developer permissions.
 */
export const getAdminDashboardSummary = async (): Promise<AdminDashboardSummary[]> => {
    try {
        const data = await api.get('/dashboard/admin-summary'); // Use your API utility
        return data as AdminDashboardSummary[];
    } catch (error) {
        console.error("Error fetching admin dashboard summary:", error);
        // Re-throw or handle as appropriate for your error handling strategy
        throw error;
    }
};

/**
 * Calculate service type distribution for customers
 */
export const calculateServiceTypeMetrics = (customers: any[]) => {
    const paidServiceCustomers = customers.filter(customer =>
        customerHasPaidServices(customer.serviceTypes || [])
    );

    const freeServiceCustomers = customers.filter(customer =>
        !customerHasPaidServices(customer.serviceTypes || [])
    );

    const serviceTypeDistribution = customers.reduce((acc, customer) => {
        const serviceTypes = customer.serviceTypes || [];
        serviceTypes.forEach((serviceType: ServiceType) => {
            acc[serviceType] = (acc[serviceType] || 0) + 1;
        });
        return acc;
    }, {} as Record<ServiceType, number>);

    return {
        paidServiceCustomers: paidServiceCustomers.length,
        freeServiceCustomers: freeServiceCustomers.length,
        serviceTypeDistribution,
        totalCustomers: customers.length
    };
};

/**
 * Calculate renewal metrics for paid services only
 */
export const calculateRenewalMetrics = (customers: any[]) => {
    const customersWithPaidServices = customers.filter(customer =>
        customerHasPaidServices(customer.serviceTypes || [])
    );

    const customersWithRenewals = customersWithPaidServices.filter(customer =>
        customer.nextRenewal !== undefined && customer.nextRenewal !== null
    );

    const now = new Date();
    const upcomingRenewals = customersWithRenewals.filter(customer => {
        const renewalDate = new Date(customer.nextRenewal);
        const daysUntilRenewal = Math.floor((renewalDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilRenewal >= 0 && daysUntilRenewal <= 30;
    });

    const overdueRenewals = customersWithRenewals.filter(customer => {
        const renewalDate = new Date(customer.nextRenewal);
        return renewalDate < now;
    });

    return {
        totalPaidCustomers: customersWithPaidServices.length,
        customersWithRenewals: customersWithRenewals.length,
        upcomingRenewals: upcomingRenewals.length,
        overdueRenewals: overdueRenewals.length,
        renewalCoverage: customersWithPaidServices.length > 0
            ? (customersWithRenewals.length / customersWithPaidServices.length) * 100
            : 0
    };
};

/**
 * Calculate review metrics for all customers
 */
export const calculateReviewMetrics = (customers: any[]) => {
    const customersWithReviews = customers.filter(customer =>
        customer.nextReview !== undefined && customer.nextReview !== null
    );

    const now = new Date();
    const upcomingReviews = customersWithReviews.filter(customer => {
        const reviewDate = new Date(customer.nextReview);
        const daysUntilReview = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilReview >= 0 && daysUntilReview <= 30;
    });

    const overdueReviews = customersWithReviews.filter(customer => {
        const reviewDate = new Date(customer.nextReview);
        return reviewDate < now;
    });

    return {
        totalCustomers: customers.length,
        customersWithReviews: customersWithReviews.length,
        upcomingReviews: upcomingReviews.length,
        overdueReviews: overdueReviews.length,
        reviewCoverage: customers.length > 0
            ? (customersWithReviews.length / customers.length) * 100
            : 0
    };
};