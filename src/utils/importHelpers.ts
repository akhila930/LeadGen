import * as XLSX from 'xlsx';
import { Lead, Customer, ServiceType } from '@/types';
import { parse, format, addMonths } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import { customerHasPaidServices } from '@/lib/serviceTypes';

export interface ParsedRow {
  [key: string]: string | number | Date | undefined;
}

export const parseFile = async (file: File): Promise<ParsedRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          reject(new Error("Failed to read file."));
          return;
        }
        
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Get the range of the worksheet
        const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
        
        // Convert to JSON with header preservation and empty cell handling
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1, // Use array format to preserve column positions
          defval: '', // Default value for empty cells
          blankrows: false // Skip completely empty rows
        });
        
        // Convert array format to object format with proper column mapping
        const headers = jsonData[0] as string[];
        const rows = jsonData.slice(1) as any[][];
        
        const processedData = rows.map(row => {
          const obj: ParsedRow = {};
          headers.forEach((header, index) => {
            if (header) {
              obj[header] = row[index] || '';
            }
          });
          return obj;
        });
        
        resolve(processedData);
      } catch (error) {
        reject(new Error("Failed to parse Excel/CSV."));
      }
    };
    
    reader.onerror = () => reject(new Error("Error reading file."));
    reader.readAsBinaryString(file);
  });
};

// Parse date from DD-MM-YYYY format
const parseDateString = (dateString: string): Date => {
  try {
    // Check if the dateString matches the expected format
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateString)) {
      return parse(dateString, 'dd-MM-yyyy', new Date());
    } else {
      // Try to parse as ISO date or other common formats
      return new Date(dateString);
    }
  } catch (error) {
    console.error("Failed to parse date:", dateString);
    return new Date(); // Return current date as fallback
  }
};

// Helper function to safely get column value with type checking
const getColumnValue = (row: ParsedRow, columnName: string, expectedType: 'string' | 'number' | 'email' = 'string'): any => {
  const value = row[columnName];
  
  // Handle empty values - return undefined for empty strings, null, or undefined
  if (value === null || value === undefined || value === '' || String(value).trim() === '') {
    return undefined;
  }
  
  const stringValue = String(value).trim();
  
  if (expectedType === 'number') {
    const numValue = Number(stringValue);
    return isNaN(numValue) ? undefined : numValue;
  }
  
  if (expectedType === 'email') {
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(stringValue) ? stringValue : undefined;
  }
  
  return stringValue;
};

// Helper function to parse comma-separated service types
const parseServiceTypes = (serviceTypeValue: any): ServiceType[] => {
  if (!serviceTypeValue || String(serviceTypeValue).trim() === '') {
    return ['training']; // Default service type
  }
  
  const serviceTypeString = String(serviceTypeValue).trim();
  
  // Split by comma and clean up each service type
  const serviceTypes = serviceTypeString
    .split(',')
    .map(type => type.trim())
    .filter(type => type !== '') // Remove empty strings
    .filter(type => {
      // Validate that it's a valid service type
      const validServiceTypes = ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'];
      return validServiceTypes.includes(type);
    });
  
  // Return default if no valid service types found
  return serviceTypes.length > 0 ? serviceTypes as ServiceType[] : ['training'];
};

// Helper function to detect data shifting issues
const detectDataShifting = (row: ParsedRow): string[] => {
  const warnings: string[] = [];
  
  // Check if assignedTo contains a number (likely income data shifted)
  if (row.assignedTo && !isNaN(Number(row.assignedTo))) {
    warnings.push(`Warning: assignedTo column contains a number (${row.assignedTo}). This might indicate data shifting.`);
  }
  
  // Check if income contains text (likely profession data shifted)
  if (row.income && isNaN(Number(row.income))) {
    warnings.push(`Warning: income column contains text (${row.income}). This might indicate data shifting.`);
  }
  
  // Check if profession contains text that looks like hobbies
  if (row.profession && typeof row.profession === 'string' && row.profession.includes(',')) {
    warnings.push(`Warning: profession column contains comma-separated values (${row.profession}). This might indicate data shifting.`);
  }
  
  return warnings;
};

export const prepareLeadData = (row: ParsedRow): Omit<Lead, 'createdAt' | 'followUps'> => {
  // Detect data shifting issues
  const shiftingWarnings = detectDataShifting(row);
  if (shiftingWarnings.length > 0) {
    console.warn('Data shifting detected:', shiftingWarnings);
  }
  
  return {
    id: uuidv4(),
    name: String(row.name || ''),
    // Email optional
    email: getColumnValue(row, 'email', 'email') || '',
    mobile: String(row.mobile || ''),
    city: String(row.city || ''),
    serviceTypes: parseServiceTypes(row.serviceType),
    status: 'new',
    lead_status: 'not_contacted',
    leadSource: getColumnValue(row, 'leadSource') || 'walk_in',
    referredBy: getColumnValue(row, 'referredBy'),
    company: getColumnValue(row, 'company'),
    aum: getColumnValue(row, 'aum', 'number'),
    assignedTo: getColumnValue(row, 'assignedTo', 'email'),
    // New optional fields
    income: getColumnValue(row, 'income', 'number'),
    profession: getColumnValue(row, 'profession'),
    hobbies: getColumnValue(row, 'hobbies'),
  };
};

export const prepareCustomerData = (row: ParsedRow): Omit<Customer, 'createdAt' | 'followUps'> => {
  // Detect data shifting issues
  const shiftingWarnings = detectDataShifting(row);
  if (shiftingWarnings.length > 0) {
    console.warn('Data shifting detected:', shiftingWarnings);
  }
  
  const startDate = row.startDate ? parse(String(row.startDate), 'dd-MM-yyyy', new Date()) : new Date();
  const serviceTypes = parseServiceTypes(row.serviceType);
  const hasPaidServices = customerHasPaidServices(serviceTypes);

  return {
    id: uuidv4(),
    name: String(row.name || ''),
    email: getColumnValue(row, 'email', 'email') || '',
    mobile: String(row.mobile || ''),
    city: String(row.city || ''),
    address: getColumnValue(row, 'address') || '',
    serviceTypes,
    status: row.status as Customer['status'] || 'active',
    startDate,
    // Only set renewal and payment fields for paid services (training)
    nextRenewal: hasPaidServices ? addMonths(startDate, 12) : undefined,
    paymentType: hasPaidServices ? (row.paymentType as Customer['paymentType'] || 'full_payment') : undefined,
    dob: row.dob ? parse(String(row.dob), 'dd-MM-yyyy', new Date()) : undefined,
    batchNo: getColumnValue(row, 'batchNo'),
    aum: getColumnValue(row, 'aum', 'number'),
    assignedTo: getColumnValue(row, 'assignedTo', 'email'),
    // New optional fields
    income: getColumnValue(row, 'income', 'number'),
    profession: getColumnValue(row, 'profession'),
    hobbies: getColumnValue(row, 'hobbies'),
    engagementFlags: {
      welcomeEmail: row.welcomeEmail === 'true',
      community: row.community === 'true',
      calls: row.calls === 'true'
    },
    renewalHistory: []
  };
};
