import { Layout } from "@/components/layout/Layout";
import { DashboardMetrics } from "@/components/dashboard/DashboardMetrics";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { DashboardTasks } from "@/components/dashboard/DashboardTasks";
import { EmployeeStatsChart } from "@/components/dashboard/EmployeeStatsChart";
import { useCRM } from "@/context/hooks";
import { DeveloperDashboard } from "@/components/dashboard/DeveloperDashboard";
import { EmployeeDashboard } from "@/components/dashboard/EmployeeDashboard";

export default function Dashboard() {
  console.log("[Dashboard] Component rendered");
  const { currentUser, developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId } = useCRM();

  return (
    <Layout>
      <div className="flex flex-col gap-4 md:gap-8">
        {currentUser?.role === 'developer' ? (
          <DeveloperDashboard />
        ) : currentUser?.role === 'employee' ? (
          <EmployeeDashboard />
        ) : (
          <>
            <DashboardMetrics />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="col-span-2">
                <DashboardCharts
                  selectedAdminId={currentUser?.role === 'developer' ? developerAdminFilterId : undefined}
                  selectedEmployeeId={currentUser?.role === 'developer' ? developerEmployeeFilterId :
                                     currentUser?.role === 'admin' ? adminEmployeeFilterId : undefined}
                  title="Service Type Distribution"
                />
              </div>
              <div>
                <DashboardTasks
                  selectedAdminId={currentUser?.role === 'developer' ? developerAdminFilterId : undefined}
                  selectedEmployeeId={currentUser?.role === 'developer' ? developerEmployeeFilterId :
                                     currentUser?.role === 'admin' ? adminEmployeeFilterId : undefined}
                />
              </div>
            </div>
            
            {/* Employee Performance Chart - Full Width */}
            <div className="w-full">
              <EmployeeStatsChart
                selectedAdminId={currentUser?.role === 'admin' ? currentUser.id : undefined}
                title="Employee Performance"
              />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
