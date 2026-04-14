import {
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";

interface CustomerTableHeaderProps {
  showAssignedTo: boolean;
  // Bulk selection controls
  allSelected?: boolean;
  someSelected?: boolean;
  onToggleAll?: (checked: boolean) => void;
}

export function CustomerTableHeader({ showAssignedTo, allSelected = false, someSelected = false, onToggleAll }: CustomerTableHeaderProps) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead className="w-[40px]">
          {onToggleAll ? (
            <div className={someSelected && !allSelected ? 'opacity-70' : ''}>
              <Checkbox checked={allSelected} onCheckedChange={(v) => onToggleAll(Boolean(v))} />
            </div>
          ) : null}
        </TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Status</TableHead>
        <TableHead>Email</TableHead>
        <TableHead>Phone</TableHead>
        <TableHead>City</TableHead>
        <TableHead>Service Types</TableHead>
        {showAssignedTo && (
          <TableHead>Assigned To</TableHead>
        )}
        <TableHead>Start Date</TableHead>
        <TableHead>Next Review/Renewal</TableHead>
        <TableHead className="text-right">Actions</TableHead>
      </TableRow>
    </TableHeader>
  );
}
