import { Button } from "@/components/ui/button";
import { Plus, FileUp, Download, RefreshCw } from "lucide-react";

interface CustomerActionsProps {
  onAddCustomer: () => void;
  onBulkUpload: () => void;
  onDownload: () => void;
  onRefresh: () => void;
  currentUserRole: string;
  canCreateCustomers: boolean;
  isRefreshing?: boolean;
}

export function CustomerActions({
  onAddCustomer,
  onBulkUpload,
  onDownload,
  onRefresh,
  currentUserRole,
  canCreateCustomers,
  isRefreshing = false,
}: CustomerActionsProps) {
  return (
    <div className="flex space-x-2">
      <Button
        variant="outline"
        onClick={onRefresh}
        disabled={isRefreshing}
      >
        <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        Refresh
      </Button>
      {canCreateCustomers && (
        <Button
          variant="outline"
          onClick={onAddCustomer}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Customer
        </Button>
      )}
      <Button
        variant="outline"
        onClick={onBulkUpload}
      >
        <FileUp className="mr-2 h-4 w-4" />
        Bulk Upload
      </Button>
      <Button
        variant="outline"
        onClick={onDownload}
      >
        <Download className="mr-2 h-4 w-4" />
        Download
      </Button>
    </div>
  );
}
