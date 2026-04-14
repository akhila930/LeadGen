import * as React from "react";
import { Button } from "@/components/ui/button";
import { ScrollTestDialog } from "@/components/test/ScrollTestDialog";
import { AddLeadDialog } from "@/components/leads/AddLeadDialog";
import { AddCustomerDialog } from "@/components/customers/AddCustomerDialog";

export default function ScrollTest() {
  const [isScrollTestOpen, setIsScrollTestOpen] = React.useState(false);
  const [isAddLeadOpen, setIsAddLeadOpen] = React.useState(false);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = React.useState(false);

  return (
    <div className="container mx-auto p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Scroll Testing Page</h1>
          <p className="text-muted-foreground mb-8">
            Test the scrolling functionality of various dialogs
          </p>
        </div>

        <div className="grid gap-4">
          <div className="p-6 border rounded-lg">
            <h2 className="text-xl font-semibold mb-3">Scroll Test Dialog</h2>
            <p className="text-sm text-muted-foreground mb-4">
              A dedicated test dialog with many fields to verify scrolling works
            </p>
            <Button onClick={() => setIsScrollTestOpen(true)} className="w-full">
              Open Scroll Test Dialog
            </Button>
          </div>

          <div className="p-6 border rounded-lg">
            <h2 className="text-xl font-semibold mb-3">Add Lead Dialog</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Test scrolling in the actual Add Lead form
            </p>
            <Button onClick={() => setIsAddLeadOpen(true)} className="w-full">
              Open Add Lead Dialog
            </Button>
          </div>

          <div className="p-6 border rounded-lg">
            <h2 className="text-xl font-semibold mb-3">Add Customer Dialog</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Test scrolling in the actual Add Customer form (longest form)
            </p>
            <Button onClick={() => setIsAddCustomerOpen(true)} className="w-full">
              Open Add Customer Dialog
            </Button>
          </div>
        </div>

        <div className="p-6 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">How to Test Scrolling:</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>1. Click any button above to open a dialog</li>
            <li>2. Look for a scrollbar on the right side of the form</li>
            <li>3. Try scrolling with mouse wheel or touch gestures</li>
            <li>4. Verify you can reach all form fields</li>
            <li>5. Check that content doesn't get cut off</li>
          </ul>
        </div>

        <div className="p-6 bg-yellow-50 rounded-lg">
          <h3 className="font-semibold text-yellow-800 mb-2">Expected Behavior:</h3>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>✅ Dialog should have a visible scrollbar when content overflows</li>
            <li>✅ Smooth scrolling with mouse wheel or touch</li>
            <li>✅ All form fields should be accessible</li>
            <li>✅ No content should be cut off at the bottom</li>
            <li>✅ Dialog should fit within screen height (90vh max)</li>
          </ul>
        </div>
      </div>

      {/* Test Dialogs */}
      <ScrollTestDialog 
        isOpen={isScrollTestOpen} 
        onClose={() => setIsScrollTestOpen(false)} 
      />
      
      <AddLeadDialog 
        isOpen={isAddLeadOpen} 
        onClose={() => setIsAddLeadOpen(false)} 
      />
      
      <AddCustomerDialog 
        isOpen={isAddCustomerOpen} 
        onClose={() => setIsAddCustomerOpen(false)} 
      />
    </div>
  );
}
