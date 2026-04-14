
import React from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface ImportInstructionsProps {
  type: 'leads' | 'customers';
}

export function ImportInstructions({ type }: ImportInstructionsProps) {
  return (
    <div className="space-y-4">
      {/* Service Type Disclaimer */}
      <Alert className="border-orange-200 bg-orange-50">
        <AlertCircle className="h-4 w-4 text-orange-600" />
        <AlertTitle className="text-orange-800">⚠️ IMPORTANT: Service Type Format</AlertTitle>
        <AlertDescription className="text-orange-700">
          <p className="font-semibold mb-2">Please write service types EXACTLY as shown below (case-sensitive):</p>
          <div className="grid grid-cols-2 gap-2 text-sm font-mono bg-white p-3 rounded border">
            <div>
              <p className="font-semibold text-green-700 mb-1">✅ Correct Format:</p>
              <ul className="space-y-1">
                <li>• <span className="bg-green-100 px-1 rounded">training</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">wealth</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">equity</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">insurance</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">mutual_funds</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">PMS</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">AIF</span></li>
                <li>• <span className="bg-green-100 px-1 rounded">others</span></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-red-700 mb-1">❌ Wrong Format:</p>
              <ul className="space-y-1 text-red-600">
                <li>• <span className="bg-red-100 px-1 rounded">Training</span> (capital T)</li>
                <li>• <span className="bg-red-100 px-1 rounded">WEALTH</span> (all caps)</li>
                <li>• <span className="bg-red-100 px-1 rounded">Mutual Funds</span> (space instead of _)</li>
                <li>• <span className="bg-red-100 px-1 rounded">pms</span> (lowercase)</li>
                <li>• <span className="bg-red-100 px-1 rounded">aif</span> (lowercase)</li>
                <li>• <span className="bg-red-100 px-1 rounded">other</span> (missing 's')</li>
              </ul>
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold">
            💡 Tip: Download the template below for the correct format and examples!
          </p>
        </AlertDescription>
      </Alert>

      <p className="text-sm text-muted-foreground">
        Upload a CSV or Excel file with {type} information. The file must include columns for
        {type === 'leads' ? ' name, email, mobile, city, and serviceType.' : ' name, email, mobile, city, serviceType, and startDate.'}
      </p>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Required columns</AlertTitle>
        <AlertDescription>
          <ul className="list-disc list-inside text-sm">
            <li><strong>name</strong> (string) - Full name</li>
            <li><strong>email</strong> (string) - Email address</li>
            <li><strong>mobile</strong> (string) - Mobile number (10-15 digits)</li>
            <li><strong>city</strong> (string) - City name</li>
            <li><strong>serviceType</strong> (string) - Must be one of the exact values shown above</li>
            {type === 'customers' && <li><strong>startDate</strong> (date) - Start date in DD-MM-YYYY format</li>}
          </ul>
          <p className="text-sm mt-2">
            <strong>Optional columns:</strong> {type === 'leads' ? 'leadSource, referredBy, company, aum, income, profession, hobbies' : 'batchNo, paymentType, address, aum, income, profession, hobbies, welcomeEmail, community, calls'}
          </p>
          {type === 'customers' && (
            <p className="text-sm mt-2 font-medium text-amber-700 bg-amber-50 p-2 rounded">
              <strong>Important:</strong> All dates must be in DD-MM-YYYY format (e.g., 15-03-2024)
            </p>
          )}
        </AlertDescription>
      </Alert>
    </div>
  );
}
