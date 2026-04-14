import { Lead, Customer, Remark } from '@/types';

/**
 * Export Service for downloading data as CSV files
 */
export class ExportService {
  /**
   * Convert array of objects to CSV string
   */
  private static arrayToCSV(data: any[], headers: string[]): string {
    if (!data || data.length === 0) {
      return headers.join(',') + '\n';
    }

    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.join(','));
    
    // Add data rows
    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header];
        
        // Handle different data types
        if (value === null || value === undefined) {
          return '';
        }
        
        if (typeof value === 'string') {
          // Escape quotes and wrap in quotes if contains comma, quote, or newline
          const escaped = value.replace(/"/g, '""');
          return escaped.includes(',') || escaped.includes('"') || escaped.includes('\n') 
            ? `"${escaped}"` 
            : escaped;
        }
        
        if (value instanceof Date) {
          return value.toISOString().split('T')[0]; // YYYY-MM-DD format
        }
        
        if (Array.isArray(value)) {
          return `"${value.join('; ')}"`;
        }
        
        return String(value);
      });
      
      csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
  }

  /**
   * Download CSV file
   */
  private static downloadCSV(csvContent: string, filename: string): void {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }

  /**
   * Export leads to CSV
   */
  static exportLeads(leads: Lead[], filename?: string): void {
    const headers = [
      'name',
      'email',
      'phone',
      'company',
      'serviceType',
      'status',
      'source',
      'assignedTo',
      'priority',
      'estimatedValue',
      'notes',
      'createdAt',
      'updatedAt'
    ];

    const processedLeads = leads.map(lead => ({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company || '',
      serviceType: lead.serviceType,
      status: lead.status,
      source: lead.source || '',
      assignedTo: lead.assignedTo || '',
      priority: lead.priority || '',
      estimatedValue: lead.estimatedValue || '',
      notes: lead.notes || '',
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt
    }));

    const csvContent = this.arrayToCSV(processedLeads, headers);
    const fileName = filename || `leads_export_${new Date().toISOString().split('T')[0]}.csv`;
    
    this.downloadCSV(csvContent, fileName);
  }

  /**
   * Export customers to CSV
   */
  static exportCustomers(customers: Customer[], filename?: string): void {
    const headers = [
      'name',
      'email',
      'phone',
      'company',
      'serviceType',
      'status',
      'assignedTo',
      'totalValue',
      'notes',
      'createdAt',
      'updatedAt'
    ];

    const processedCustomers = customers.map(customer => ({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company || '',
      serviceType: customer.serviceType,
      status: customer.status,
      assignedTo: customer.assignedTo || '',
      totalValue: customer.totalValue || '',
      notes: customer.notes || '',
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt
    }));

    const csvContent = this.arrayToCSV(processedCustomers, headers);
    const fileName = filename || `customers_export_${new Date().toISOString().split('T')[0]}.csv`;
    
    this.downloadCSV(csvContent, fileName);
  }

  /**
   * Export remarks to CSV
   */
  static exportRemarks(remarks: Remark[], filename?: string): void {
    const headers = [
      'type',
      'entityName',
      'content',
      'createdBy',
      'createdAt',
      'updatedAt'
    ];

    const processedRemarks = remarks.map(remark => ({
      type: remark.type,
      entityName: remark.leadId ? 'Lead' : remark.customerId ? 'Customer' : 'Unknown',
      content: remark.content,
      createdBy: remark.createdBy || '',
      createdAt: remark.createdAt,
      updatedAt: remark.updatedAt
    }));

    const csvContent = this.arrayToCSV(processedRemarks, headers);
    const fileName = filename || `remarks_export_${new Date().toISOString().split('T')[0]}.csv`;
    
    this.downloadCSV(csvContent, fileName);
  }

  /**
   * Export filtered data based on current filters
   */
  static exportFilteredLeads(
    leads: Lead[], 
    filters: {
      search?: string;
      status?: string;
      serviceType?: string;
      assignedTo?: string;
      priority?: string;
    },
    filename?: string
  ): void {
    let filteredLeads = [...leads];

    // Apply filters
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredLeads = filteredLeads.filter(lead =>
        lead.name.toLowerCase().includes(searchLower) ||
        lead.email.toLowerCase().includes(searchLower) ||
        lead.company?.toLowerCase().includes(searchLower)
      );
    }

    if (filters.status && filters.status !== 'all') {
      filteredLeads = filteredLeads.filter(lead => lead.status === filters.status);
    }

    if (filters.serviceType && filters.serviceType !== 'all') {
      filteredLeads = filteredLeads.filter(lead => lead.serviceType === filters.serviceType);
    }

    if (filters.assignedTo && filters.assignedTo !== 'all') {
      filteredLeads = filteredLeads.filter(lead => lead.assignedTo === filters.assignedTo);
    }

    if (filters.priority && filters.priority !== 'all') {
      filteredLeads = filteredLeads.filter(lead => lead.priority === filters.priority);
    }

    const fileName = filename || `filtered_leads_export_${new Date().toISOString().split('T')[0]}.csv`;
    this.exportLeads(filteredLeads, fileName);
  }

  /**
   * Export filtered customers
   */
  static exportFilteredCustomers(
    customers: Customer[],
    filters: {
      search?: string;
      status?: string;
      serviceType?: string;
      assignedTo?: string;
    },
    filename?: string
  ): void {
    let filteredCustomers = [...customers];

    // Apply filters
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredCustomers = filteredCustomers.filter(customer =>
        customer.name.toLowerCase().includes(searchLower) ||
        customer.email.toLowerCase().includes(searchLower) ||
        customer.company?.toLowerCase().includes(searchLower)
      );
    }

    if (filters.status && filters.status !== 'all') {
      filteredCustomers = filteredCustomers.filter(customer => customer.status === filters.status);
    }

    if (filters.serviceType && filters.serviceType !== 'all') {
      filteredCustomers = filteredCustomers.filter(customer => customer.serviceType === filters.serviceType);
    }

    if (filters.assignedTo && filters.assignedTo !== 'all') {
      filteredCustomers = filteredCustomers.filter(customer => customer.assignedTo === filters.assignedTo);
    }

    const fileName = filename || `filtered_customers_export_${new Date().toISOString().split('T')[0]}.csv`;
    this.exportCustomers(filteredCustomers, fileName);
  }

  /**
   * Export filtered remarks
   */
  static exportFilteredRemarks(
    remarks: Remark[],
    filters: {
      search?: string;
      type?: string;
    },
    filename?: string
  ): void {
    let filteredRemarks = [...remarks];

    // Apply filters
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredRemarks = filteredRemarks.filter(remark =>
        remark.content.toLowerCase().includes(searchLower)
      );
    }

    if (filters.type && filters.type !== 'all') {
      filteredRemarks = filteredRemarks.filter(remark => remark.type === filters.type);
    }

    const fileName = filename || `filtered_remarks_export_${new Date().toISOString().split('T')[0]}.csv`;
    this.exportRemarks(filteredRemarks, fileName);
  }
}
