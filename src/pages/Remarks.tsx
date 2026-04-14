import { RemarksList } from "@/components/remarks/RemarksList";
import { Layout } from "@/components/layout/Layout";
import { useCRM } from "@/context/hooks";

export default function RemarksPage() {
  const { currentUser, developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId } = useCRM();

  return (
    <Layout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Remarks</h1>
            <p className="text-muted-foreground">
              View and manage all remarks across leads and customers
              {currentUser?.role === 'developer' && (
                <span className="block mt-1 text-xs">
                  💡 Use the admin filter in the top bar to view remarks for specific admins/employees
                </span>
              )}
              {currentUser?.role === 'admin' && (
                <span className="block mt-1 text-xs">
                  💡 Use the employee filter in the top bar to view remarks for specific employees
                </span>
              )}
            </p>
          </div>
        </div>
        <RemarksList />
      </div>
    </Layout>
  );
}