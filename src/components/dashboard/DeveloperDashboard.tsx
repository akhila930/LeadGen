import React from 'react';
import { useCRM } from '@/context/hooks';
import { DeveloperDashboardMetrics } from './DeveloperDashboardMetrics';
import { AdminStatsChart } from './AdminStatsChart';

export function DeveloperDashboard() {
    const { developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId, currentUser } = useCRM();

    return (
        <div className="space-y-6">
            {/* Add the dashboard metrics component */}
            <DeveloperDashboardMetrics
                selectedAdminId={currentUser?.role === 'developer' ? developerAdminFilterId : undefined}
                selectedEmployeeId={currentUser?.role === 'developer' ? developerEmployeeFilterId :
                                   currentUser?.role === 'admin' ? adminEmployeeFilterId : undefined}
            />
            
            {/* Add admin stats chart for developers - Full Width */}
            <div className="w-full">
                <AdminStatsChart
                    title="Admin Performance"
                />
            </div>
        </div>
    );
}