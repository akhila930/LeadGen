import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { AlertCircle, Download, UserCheck } from "lucide-react";
import { CheckCircle2 } from "lucide-react";
import { useCRM } from "@/context/hooks";
import { useToast } from "@/hooks/use-toast";
import { ServiceType, Lead, Customer } from "@/types";
import { FileUploadSection } from "./FileUploadSection";
import { ValidationTable } from "./ValidationTable";
import { ImportInstructions } from "./ImportInstructions";
import { validateLeadData, validateCustomerData } from "@/utils/validation/importValidation";
import { parseFile, prepareLeadData, prepareCustomerData, ParsedRow } from "@/utils/importHelpers";
import { downloadLeadsTemplate, downloadCustomersTemplate } from "@/utils/templateGenerator";

type ParsedData = ParsedRow;

interface BulkUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'leads' | 'customers';
  showTabs?: boolean;
}

export function BulkUploadDialog({ isOpen, onClose, defaultTab = "leads", showTabs = true }: BulkUploadDialogProps) {
  const { addLead, addCustomer, currentUser, fetchLeads, fetchCustomers, hasServiceTypeAccess, users } = useCRM();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState(defaultTab);
  const [file, setFile] = React.useState<File | null>(null);
  const [parsedData, setParsedData] = React.useState<ParsedData[]>([]);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
  const [validationSuccess, setValidationSuccess] = React.useState(false);
  const [uploadStatus, setUploadStatus] = React.useState<"idle" | "validating" | "uploading" | "success" | "error">("idle");
  const [selectedAssignee, setSelectedAssignee] = React.useState<string>("");

  // Get available assignees based on user role
  const getAvailableAssignees = () => {
    if (!currentUser) return [];

    if (currentUser.role === 'developer') {
      // Developer can assign to any admin or employee
      return users.filter(user => user.role === 'admin' || user.role === 'employee');
    } else if (currentUser.role === 'admin') {
      // Admin can assign to any employee
      return users.filter(user => user.role === 'employee');
    } else {
      // Employee can only assign to themselves
      return [currentUser];
    }
  };

  const availableAssignees = getAvailableAssignees();

  // Set default assignee based on user role
  React.useEffect(() => {
    if (currentUser && !selectedAssignee) {
      if (currentUser.role === 'employee') {
        // Employee: auto-assign to themselves
        setSelectedAssignee(currentUser.id);
      } else if (availableAssignees.length > 0) {
        // Admin/Developer: no default selection, let them choose
        setSelectedAssignee("");
      }
    }
  }, [currentUser, availableAssignees.length, selectedAssignee]);

  // Update active tab when defaultTab changes
  React.useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  // Reset state when dialog opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setParsedData([]);
      setValidationErrors([]);
      setValidationSuccess(false);
      setUploadStatus("idle");
      // Reset assignee selection (will be set again by the effect above)
      if (currentUser?.role !== 'employee') {
        setSelectedAssignee("");
      }
    }
  }, [isOpen, currentUser?.role]);

  // Helper function to render content for a specific type
  const renderContent = (type: 'leads' | 'customers') => {
    const allServiceTypes = ["training", "wealth", "equity", "insurance", "mutual_funds", "PMS", "AIF", "others"] as ServiceType[];
    const accessibleTypes = allServiceTypes.filter(serviceType => hasServiceTypeAccess(serviceType));

    return (
      <>
        <ImportInstructions type={type} />
        <div className="mt-4 space-y-2">
          <div className="text-sm font-medium text-gray-700 mb-2">
            📥 Download Template (Choose based on service type):
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (type === 'leads') {
                  downloadLeadsTemplate(currentUser?.role, accessibleTypes, 'training');
                } else {
                  downloadCustomersTemplate(currentUser?.role, accessibleTypes, 'training');
                }
              }}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Training Services Template
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (type === 'leads') {
                  downloadLeadsTemplate(currentUser?.role, accessibleTypes, 'non-training');
                } else {
                  downloadCustomersTemplate(currentUser?.role, accessibleTypes, 'non-training');
                }
              }}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Non-Training Services Template
            </Button>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            • <strong>Training Template:</strong> For paid {type === 'leads' ? 'training services' : 'training services (includes payment/renewal fields)'}
            <br />
            • <strong>Non-Training Template:</strong> For free services (wealth, equity, insurance, etc.)
          </div>
        </div>
      </>
    );
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setParsedData([]);
      setValidationErrors([]);
      setValidationSuccess(false);
      setUploadStatus("idle");
    }
  };

  const validateAndParseFile = async () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload.",
        variant: "destructive",
      });
      return;
    }

    setUploadStatus("validating");
    setValidationErrors([]);

    try {
      const jsonData = await parseFile(file);
      const errors = activeTab === "leads" 
        ? validateLeadData(jsonData)
        : validateCustomerData(jsonData);

      // Check for data shifting issues
      const shiftingWarnings: string[] = [];
      jsonData.forEach((row, index) => {
        // Check if assignedTo contains a number (likely income data shifted)
        if (row.assignedTo && !isNaN(Number(row.assignedTo))) {
          shiftingWarnings.push(`Row ${index + 1}: assignedTo column contains a number (${row.assignedTo}). This might indicate data shifting.`);
        }
        
        // Check if income contains text (likely profession data shifted)
        if (row.income && isNaN(Number(row.income))) {
          shiftingWarnings.push(`Row ${index + 1}: income column contains text (${row.income}). This might indicate data shifting.`);
        }
        
        // Check if profession contains text that looks like hobbies
        if (row.profession && typeof row.profession === 'string' && row.profession.includes(',')) {
          shiftingWarnings.push(`Row ${index + 1}: profession column contains comma-separated values (${row.profession}). This might indicate data shifting.`);
        }
      });

      const allErrors = [...errors, ...shiftingWarnings];

      if (allErrors.length > 0) {
        setValidationErrors(allErrors);
        setValidationSuccess(false);
        setUploadStatus("error");
      } else {
        setParsedData(jsonData);
        setValidationSuccess(true);
        setUploadStatus("idle");
      }
    } catch (error) {
      setValidationErrors([error instanceof Error ? error.message : "An unexpected error occurred"]);
      setUploadStatus("error");
    }
  };

  const handleImport = async () => {
    if (!validationSuccess || parsedData.length === 0) {
      toast({
        title: "Validation required",
        description: "Please validate the file first.",
        variant: "destructive",
      });
      return;
    }

    // Validate assignee selection for admin/developer
    if (currentUser?.role !== 'employee' && !selectedAssignee) {
      toast({
        title: "No assignee selected",
        description: "Please select who to assign the data to.",
        variant: "destructive",
      });
      return;
    }

    setUploadStatus("uploading");

    try {
      let successCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      if (activeTab === "leads") {
        for (const row of parsedData) {
          try {
            const leadData = prepareLeadData(row);
            // Use assignedTo from Excel if provided and not empty, otherwise use selected assignee
            if (!leadData.assignedTo || leadData.assignedTo.trim() === '') {
              leadData.assignedTo = selectedAssignee || currentUser?.id;
            }
            console.log('Prepared lead data for bulk upload:', leadData);
            await addLead(leadData);
            successCount++;
          } catch (error) {
            console.error("Error adding lead:", error);
            errorCount++;
            errors.push(`Failed to import lead: ${row.name || 'Unknown'}`);
          }
        }
        // Refresh leads list after successful import
        if (successCount > 0) {
          await fetchLeads();
        }
      } else {
        for (const row of parsedData) {
          try {
            const customerData = prepareCustomerData(row);
            // Use assignedTo from Excel if provided and not empty, otherwise use selected assignee
            if (!customerData.assignedTo || customerData.assignedTo.trim() === '') {
              customerData.assignedTo = selectedAssignee || currentUser?.id;
            }
            await addCustomer(customerData);
            successCount++;
          } catch (error) {
            console.error("Error adding customer:", error);
            errorCount++;
            errors.push(`Failed to import customer: ${row.name || 'Unknown'}`);
          }
        }
        // Refresh customers list after successful import
        if (successCount > 0) {
          await fetchCustomers();
        }
      }

      if (errorCount > 0) {
        setValidationErrors(errors);
        setUploadStatus("error");
        toast({
          title: "Import completed with errors",
          description: `Successfully imported ${successCount} ${activeTab}. ${errorCount} records failed.`,
          variant: "destructive",
        });
      } else {
        setUploadStatus("success");
        toast({
          title: "Import completed",
          description: `Successfully imported ${successCount} ${activeTab}.`,
        });
      }

      setTimeout(() => {
        onClose();
        // Reset state
        setFile(null);
        setParsedData([]);
        setValidationErrors([]);
        setValidationSuccess(false);
        setUploadStatus("idle");
      }, 1500);
    } catch (error) {
      setUploadStatus("error");
      toast({
        title: "Import failed",
        description: "An error occurred during import. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Import</DialogTitle>
          <DialogDescription>
            Import multiple {activeTab} at once from a spreadsheet or CSV file
          </DialogDescription>
        </DialogHeader>

        {showTabs ? (
          <Tabs defaultValue={defaultTab} onValueChange={setActiveTab} value={activeTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="leads">Import Leads</TabsTrigger>
              <TabsTrigger value="customers">Import Customers</TabsTrigger>
            </TabsList>

            <TabsContent value="leads">
              {renderContent('leads')}
            </TabsContent>

          <TabsContent value="customers">
            {renderContent('customers')}
          </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-4">
            {renderContent(activeTab)}
          </div>
        )}

        <div className="mt-6 space-y-6">
            <FileUploadSection onFileChange={handleFileChange} />

            {/* Assignee Selection */}
            {file && availableAssignees.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4" />
                  <Label htmlFor="assignee-select" className="text-sm font-medium">
                    {currentUser?.role === 'employee'
                      ? 'Data will be assigned to you automatically'
                      : `Assign ${activeTab} to:`
                    }
                  </Label>
                </div>

                {currentUser?.role !== 'employee' && (
                  <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
                    <SelectTrigger id="assignee-select" className="w-full">
                      <SelectValue placeholder="Select who to assign the data to..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableAssignees.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name} ({user.email}) - {user.role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {currentUser?.role === 'employee' && (
                  <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-md">
                    All imported {activeTab} will be automatically assigned to you: <strong>{currentUser.name}</strong>
                  </div>
                )}
              </div>
            )}

            {file && (
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  onClick={validateAndParseFile}
                  disabled={uploadStatus === "validating" || uploadStatus === "uploading"}
                >
                  {uploadStatus === "validating" ? "Validating..." : "Validate File"}
                </Button>

                <Button
                  onClick={handleImport}
                  disabled={!validationSuccess || uploadStatus === "uploading" || uploadStatus === "validating"}
                >
                  {uploadStatus === "uploading" ? "Importing..." : "Import Data"}
                </Button>
              </div>
            )}

            {(uploadStatus === "error" || validationErrors.length > 0) && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Validation errors</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc list-inside">
                    {validationErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {uploadStatus === "success" && (
              <Alert variant="default" className="bg-success-light text-success-dark border-success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>Success</AlertTitle>
                <AlertDescription>
                  Successfully imported {parsedData.length} {activeTab}.
                </AlertDescription>
              </Alert>
            )}

            {validationSuccess && parsedData.length > 0 && (
              <div className="space-y-4">
                <Alert variant="default">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Validation successful</AlertTitle>
                  <AlertDescription>
                    Found {parsedData.length} valid records. Click "Import Data" to proceed.
                  </AlertDescription>
                </Alert>
                <ValidationTable data={parsedData} />
              </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
