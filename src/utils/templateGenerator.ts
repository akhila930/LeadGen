import * as XLSX from 'xlsx';
import { ServiceType } from '@/types';
import { customerHasPaidServices } from '@/lib/serviceTypes';

// Template data for leads - now generates separate templates for training vs non-training
export const getLeadsTemplate = (userRole?: string, accessibleServiceTypes?: ServiceType[], templateType: 'training' | 'non-training' = 'training') => {
  // Base headers for all lead types
  const baseHeaders = [
    'name',
    'email',
    'mobile',
    'city',
    'serviceType',
    'leadSource',
    'referredBy',
    'company',
    'aum',
    'assignedTo',
    // New optional columns
    'income',
    'profession',
    'hobbies'
  ];

  // Remove assignedTo column from templates - assignment will be handled during upload
  const headers = baseHeaders;

  // Get service types based on template type
  const getServiceTypesForTemplate = () => {
    if (templateType === 'training') {
      return ['training'];
    } else {
      return ['wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'];
    }
  };

  const templateServiceTypes = getServiceTypesForTemplate();
  const availableServiceTypes = accessibleServiceTypes && accessibleServiceTypes.length > 0
    ? accessibleServiceTypes.filter(type => templateServiceTypes.includes(type))
    : templateServiceTypes;

  // Create sample data based on template type
  const createLeadSampleRecord = (name: string, email: string, mobile: string, city: string, serviceType: ServiceType, leadSource: string, referredBy: string, company: string, aum: number, assignedTo: string, income: number, profession: string, hobbies: string) => {
    return {
      name,
      email,
      mobile,
      city,
      serviceType,
      leadSource,
      referredBy,
      company,
      aum,
      assignedTo,
      income,
      profession,
      hobbies
    };
  };

  const sampleData = [
    createLeadSampleRecord(
      'John Doe',
      'john.doe@example.com',
      '9876543210',
      'Mumbai',
      templateType === 'training' ? 'training' : 'wealth,equity',
      'walk_in',
      'Jane Smith',
      'ABC Corp',
      templateType === 'training' ? 500000 : 1000000,
      'admin@example.com', // assignedTo
      1200000, // income
      'Software Engineer', // profession
      'Reading, Traveling' // hobbies
    ),
    createLeadSampleRecord(
      'Jane Smith',
      'jane.smith@example.com',
      '9876543211',
      'Delhi',
      templateType === 'training' ? 'training,wealth' : 'equity,insurance',
      'reference',
      'John Doe',
      'XYZ Ltd',
      templateType === 'training' ? 750000 : 1500000,
      'manager@example.com', // assignedTo
      800000, // income
      'Business Analyst', // profession
      'Cooking, Yoga' // hobbies
    )
  ];

  const serviceTypesList = availableServiceTypes.join(', ');
  const templateTypeTitle = templateType === 'training' ? 'TRAINING SERVICES' : 'NON-TRAINING SERVICES';

  const instructions = userRole === 'employee' ? [
    `INSTRUCTIONS FOR LEADS BULK UPLOAD (EMPLOYEE) - ${templateTypeTitle}:`,
    '',
    `This template is specifically for ${templateType === 'training' ? 'TRAINING service type (paid service)' : 'NON-TRAINING service types (free services)'}.`,
    '',
    'REQUIRED COLUMNS (must be present):',
    '• name - Full name of the lead',
    '• email - Valid email address',
    '• mobile - 10-15 digit mobile number',
    '• city - City name',
    `• serviceType - Must be one or more of: ${serviceTypesList}`,
    '  ⚠️  IMPORTANT: Service types are case-sensitive! Use exact spelling as shown.',
    '  ✅ Single service: training, wealth, mutual_funds, PMS, AIF',
    '  ✅ Multiple services: training,wealth or training,wealth,insurance',
    '  ❌ Wrong: Training, WEALTH, Mutual Funds, pms, aif',
    '',
    'OPTIONAL COLUMNS:',
    '• leadSource - Either "walk_in" or "reference"',
    '• referredBy - Name of the person who referred (if leadSource is "reference")',
    '• company - Company name',
    `• aum - Total Investment (number)${templateType === 'training' ? ' - Important for training services' : ' - Optional for free services'}`,
    '• assignedTo - Email address of the staff member to assign this lead to (optional)',
    '',
    'EMPLOYEE NOTES:',
    '• All leads will be automatically assigned to you',
    `• This template is for ${templateType === 'training' ? 'PAID training services only' : 'FREE services only (wealth, equity, insurance, etc.)'}`,
    '• Delete this instruction sheet before uploading',
    '• Keep the header row intact',
    '• Fill in the sample data or replace with your own data',
    '• Ensure all required fields are filled',
    '• Service types are case-sensitive'
  ] : [
    `INSTRUCTIONS FOR LEADS BULK UPLOAD - ${templateTypeTitle}:`,
    '',
    `This template is specifically for ${templateType === 'training' ? 'TRAINING service type (paid service)' : 'NON-TRAINING service types (free services)'}.`,
    '',
    'REQUIRED COLUMNS (must be present):',
    '• name - Full name of the lead',
    '• email - Valid email address',
    '• mobile - 10-15 digit mobile number',
    '• city - City name',
    `• serviceType - Must be one or more of: ${serviceTypesList}`,
    '  ⚠️  IMPORTANT: Service types are case-sensitive! Use exact spelling as shown.',
    '  ✅ Single service: training, wealth, mutual_funds, PMS, AIF',
    '  ✅ Multiple services: training,wealth or training,wealth,insurance',
    '  ❌ Wrong: Training, WEALTH, Mutual Funds, pms, aif',
    '',
    'OPTIONAL COLUMNS:',
    '• leadSource - Either "walk_in" or "reference"',
    '• referredBy - Name of the person who referred (if leadSource is "reference")',
    '• company - Company name',
    `• aum - Total Investment (number)${templateType === 'training' ? ' - Important for training services' : ' - Optional for free services'}`,
    '• income - Annual income (number)',
    '• profession - Occupation/profession',
    '• hobbies - Hobbies and interests',
    '',
    'NOTES:',
    `• This template is for ${templateType === 'training' ? 'PAID training services only' : 'FREE services only (wealth, equity, insurance, etc.)'}`,
    '• Assignment will be handled during upload - no assignedTo column needed',
    '• Delete this instruction sheet before uploading',
    '• Keep the header row intact',
    '• Fill in the sample data or replace with your own data',
    '• Ensure all required fields are filled',
    '• Service types are case-sensitive'
  ];

  return { headers, sampleData, instructions };
};

// Template data for customers - now generates separate templates for training vs non-training
export const getCustomersTemplate = (userRole?: string, accessibleServiceTypes?: ServiceType[], templateType: 'training' | 'non-training' = 'training') => {
  // Get service types based on template type
  const getServiceTypesForTemplate = () => {
    if (templateType === 'training') {
      return ['training'];
    } else {
      return ['wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'];
    }
  };

  const templateServiceTypes = getServiceTypesForTemplate();
  const availableServiceTypes = accessibleServiceTypes && accessibleServiceTypes.length > 0
    ? accessibleServiceTypes.filter(type => templateServiceTypes.includes(type))
    : templateServiceTypes;

  // Base headers for all customer types
  const baseHeaders = [
    'name',
    'email',
    'mobile',
    'city',
    'serviceType',
    'startDate',
    'address',
    'status'
  ];

  // Add payment fields only for training template
  const headersWithPayment = templateType === 'training'
    ? [...baseHeaders, 'paymentType']
    : baseHeaders;

  // Add remaining fields
  const allHeaders = [
    ...headersWithPayment,
    'dob',
    'batchNo',
    'aum',
    'assignedTo',
    // New optional columns
    'income',
    'profession',
    'hobbies'
  ];

  // Remove assignedTo column from templates - assignment will be handled during upload
  const headers = [
    ...allHeaders,
    'welcomeEmail',
    'community',
    'calls'
  ];

  // Create sample data based on template type
  const createCustomerSampleRecord = (name: string, email: string, mobile: string, city: string, address: string, serviceType: ServiceType, dob: string, batchNo: string, aum: number, assignedTo: string, income: number, profession: string, hobbies: string, welcomeEmail: string, community: string, calls: string) => {
    const baseRecord = {
      name,
      email,
      mobile,
      city,
      serviceType,
      startDate: '15-01-2024',
      address,
      status: 'active',
      dob,
      batchNo,
      aum,
      assignedTo,
      income,
      profession,
      hobbies,
      welcomeEmail,
      community,
      calls
    };

    // Add payment fields only for training template
    const recordWithPayment = templateType === 'training'
      ? { ...baseRecord, paymentType: 'full_payment' }
      : baseRecord;

    // Add assignedTo for non-employee roles
    return recordWithPayment;
  };

  const sampleData = [
    createCustomerSampleRecord(
      'Alice Johnson',
      'alice.johnson@example.com',
      '9876543212',
      'Bangalore',
      '123 Main Street, Bangalore',
      templateType === 'training' ? 'training' : 'wealth,equity',
      '15-06-1990',
      templateType === 'training' ? 'BATCH001' : '',
      templateType === 'training' ? 750000 : 1500000,
      'admin@example.com', // assignedTo
      1200000, // income
      'Software Engineer', // profession
      'Reading, Traveling', // hobbies
      'true',
      'false',
      'true'
    ),
    createCustomerSampleRecord(
      'Bob Wilson',
      'bob.wilson@example.com',
      '9876543213',
      'Chennai',
      '456 Oak Avenue, Chennai',
      templateType === 'training' ? 'training,wealth' : 'equity,insurance',
      '22-08-1985',
      templateType === 'training' ? 'BATCH002' : '',
      templateType === 'training' ? 1200000 : 2000000,
      'manager@example.com', // assignedTo
      800000, // income
      'Business Analyst', // profession
      'Cooking, Yoga', // hobbies
      'true',
      'true',
      'false'
    )
  ];

  const serviceTypesList = availableServiceTypes.join(', ');

  const templateTypeTitle = templateType === 'training' ? 'TRAINING SERVICES' : 'NON-TRAINING SERVICES';

  const instructions = userRole === 'employee' ? [
    `INSTRUCTIONS FOR CUSTOMERS BULK UPLOAD (EMPLOYEE) - ${templateTypeTitle}:`,
    '',
    `This template is specifically for ${templateType === 'training' ? 'TRAINING service type (paid service)' : 'NON-TRAINING service types (free services)'}.`,
    '',
    'REQUIRED COLUMNS (must be present):',
    '• name - Full name of the customer',
    '• email - Valid email address',
    '• mobile - 10-15 digit mobile number',
    '• city - City name',
    `• serviceType - Must be one or more of: ${serviceTypesList}`,
    '  ⚠️  IMPORTANT: Service types are case-sensitive! Use exact spelling as shown.',
    '  ✅ Single service: training, wealth, mutual_funds, PMS, AIF',
    '  ✅ Multiple services: training,wealth or training,wealth,insurance',
    '  ❌ Wrong: Training, WEALTH, Mutual Funds, pms, aif',
    '• startDate - Start date in DD-MM-YYYY format (e.g., 15-01-2024)',
    '',
    'OPTIONAL COLUMNS:',
    '• address - Full address',
    '• status - Customer status (default: "active")',
    ...(templateType === 'training' ? ['• paymentType - Either "full_payment" or "installment" (for training services)'] : []),
    '• dob - Date of birth in DD-MM-YYYY format',
    ...(templateType === 'training' ? ['• batchNo - Batch number/identifier (important for training)'] : ['• batchNo - Batch number/identifier (optional)']),
    `• aum - Total Investment (number)${templateType === 'training' ? ' - Important for training services' : ' - Optional for free services'}`,
    '• income - Annual income (number)',
    '• profession - Occupation/profession',
    '• hobbies - Hobbies and interests',
    '• welcomeEmail - "true" or "false" for welcome email flag',
    '• community - "true" or "false" for community engagement flag',
    '• calls - "true" or "false" for calls engagement flag',
    '',
    'EMPLOYEE NOTES:',
    '• All customers will be automatically assigned to you during upload',
    `• This template is for ${templateType === 'training' ? 'PAID training services only' : 'FREE services only (wealth, equity, insurance, etc.)'}`,
    ...(templateType === 'training' ? ['• Payment and renewal fields are included for training services'] : ['• No payment or renewal fields needed for free services']),
    '• Assignment will be handled during upload - no assignedTo column needed',
    '• Delete this instruction sheet before uploading',
    '• Keep the header row intact',
    '• Fill in the sample data or replace with your own data',
    '• Ensure all required fields are filled',
    '• Date format must be DD-MM-YYYY',
    '• Boolean fields (welcomeEmail, community, calls) must be "true" or "false"',
    '• Service types are case-sensitive'
  ] : [
    `INSTRUCTIONS FOR CUSTOMERS BULK UPLOAD - ${templateTypeTitle}:`,
    '',
    `This template is specifically for ${templateType === 'training' ? 'TRAINING service type (paid service)' : 'NON-TRAINING service types (free services)'}.`,
    '',
    'REQUIRED COLUMNS (must be present):',
    '• name - Full name of the customer',
    '• email - Valid email address',
    '• mobile - 10-15 digit mobile number',
    '• city - City name',
    `• serviceType - Must be one or more of: ${serviceTypesList}`,
    '  ⚠️  IMPORTANT: Service types are case-sensitive! Use exact spelling as shown.',
    '  ✅ Single service: training, wealth, mutual_funds, PMS, AIF',
    '  ✅ Multiple services: training,wealth or training,wealth,insurance',
    '  ❌ Wrong: Training, WEALTH, Mutual Funds, pms, aif',
    '• startDate - Start date in DD-MM-YYYY format (e.g., 15-01-2024)',
    '',
    'OPTIONAL COLUMNS:',
    '• address - Full address',
    '• status - Customer status (default: "active")',
    ...(templateType === 'training' ? ['• paymentType - Either "full_payment" or "installment" (for training services)'] : []),
    '• dob - Date of birth in DD-MM-YYYY format',
    ...(templateType === 'training' ? ['• batchNo - Batch number/identifier (important for training)'] : ['• batchNo - Batch number/identifier (optional)']),
    `• aum - Total Investment (number)${templateType === 'training' ? ' - Important for training services' : ' - Optional for free services'}`,
    '• assignedTo - Email address of the staff member to assign this customer to (optional)',
    '• income - Annual income (number)',
    '• profession - Occupation/profession',
    '• hobbies - Hobbies and interests',
    '• welcomeEmail - "true" or "false" for welcome email flag',
    '• community - "true" or "false" for community engagement flag',
    '• calls - "true" or "false" for calls engagement flag',
    '',
    'NOTES:',
    `• This template is for ${templateType === 'training' ? 'PAID training services only' : 'FREE services only (wealth, equity, insurance, etc.)'}`,
    ...(templateType === 'training' ? ['• Payment and renewal fields are included for training services'] : ['• No payment or renewal fields needed for free services']),
    '• Assignment will be handled during upload - no assignedTo column needed',
    '• Delete this instruction sheet before uploading',
    '• Keep the header row intact',
    '• Fill in the sample data or replace with your own data',
    '• Ensure all required fields are filled',
    '• Date format must be DD-MM-YYYY',
    '• Boolean fields (welcomeEmail, community, calls) must be "true" or "false"',
    '• Service types are case-sensitive'
  ];

  return { headers, sampleData, instructions };
};

// Function to download leads template
export const downloadLeadsTemplate = (userRole?: string, accessibleServiceTypes?: ServiceType[], templateType: 'training' | 'non-training' = 'training') => {
  const { headers, sampleData, instructions } = getLeadsTemplate(userRole, accessibleServiceTypes, templateType);
  
  // Create workbook
  const workbook = XLSX.utils.book_new();
  
  // Create instructions sheet
  const instructionsSheet = XLSX.utils.aoa_to_sheet(instructions.map(line => [line]));
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');
  
  // Create data sheet with headers and sample data
  const dataSheet = XLSX.utils.json_to_sheet(sampleData);
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Leads Template');
  
  // Download file with template type in filename
  const templateTypeName = templateType === 'training' ? 'training' : 'non_training';
  XLSX.writeFile(workbook, `leads_template_${templateTypeName}.xlsx`);
};

// Function to download customers template
export const downloadCustomersTemplate = (userRole?: string, accessibleServiceTypes?: ServiceType[], templateType: 'training' | 'non-training' = 'training') => {
  const { headers, sampleData, instructions } = getCustomersTemplate(userRole, accessibleServiceTypes, templateType);
  
  // Create workbook
  const workbook = XLSX.utils.book_new();
  
  // Create instructions sheet
  const instructionsSheet = XLSX.utils.aoa_to_sheet(instructions.map(line => [line]));
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');
  
  // Create data sheet with headers and sample data
  const dataSheet = XLSX.utils.json_to_sheet(sampleData);
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Customers Template');
  
  // Download file with template type in filename
  const templateTypeName = templateType === 'training' ? 'training' : 'non_training';
  XLSX.writeFile(workbook, `customers_template_${templateTypeName}.xlsx`);
};
