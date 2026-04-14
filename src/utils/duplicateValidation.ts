/**
 * Utility functions for duplicate validation and user-friendly error messages
 */

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  duplicateType?: 'email' | 'mobile';
  existingName?: string;
  existingId?: string;
  createdDate?: string;
  message?: string;
}

/**
 * Normalize phone number for comparison
 * Removes all non-digit characters
 */
export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Normalize email for comparison
 * Converts to lowercase and trims whitespace
 */
export function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

/**
 * Check if two phone numbers are the same after normalization
 */
export function arePhoneNumbersEqual(phone1: string, phone2: string): boolean {
  const normalized1 = normalizePhoneNumber(phone1);
  const normalized2 = normalizePhoneNumber(phone2);
  return normalized1 === normalized2 && normalized1.length >= 10;
}

/**
 * Check if two emails are the same after normalization
 */
export function areEmailsEqual(email1: string, email2: string): boolean {
  return normalizeEmail(email1) === normalizeEmail(email2);
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format
 */
export function isValidPhoneNumber(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  return normalized.length >= 10 && normalized.length <= 15;
}

/**
 * Parse duplicate error message from backend
 */
export function parseDuplicateError(errorMessage: string): DuplicateCheckResult {
  const result: DuplicateCheckResult = {
    isDuplicate: false
  };

  // Check if it's a duplicate error
  if (errorMessage.includes('already exists')) {
    result.isDuplicate = true;
    result.message = errorMessage;

    // Extract duplicate type
    if (errorMessage.includes('email')) {
      result.duplicateType = 'email';
    } else if (errorMessage.includes('mobile')) {
      result.duplicateType = 'mobile';
    }

    // Extract existing name (pattern: "exists (Name, created on Date)")
    const nameMatch = errorMessage.match(/exists \(([^,]+),/);
    if (nameMatch) {
      result.existingName = nameMatch[1];
    }

    // Extract created date (pattern: "created on Date)")
    const dateMatch = errorMessage.match(/created on ([^)]+)\)/);
    if (dateMatch) {
      result.createdDate = dateMatch[1];
    }
  }

  return result;
}

/**
 * Generate user-friendly duplicate error message
 */
export function generateDuplicateMessage(
  duplicateType: 'email' | 'mobile',
  value: string,
  existingName?: string,
  createdDate?: string,
  entityType: 'lead' | 'customer' = 'lead'
): string {
  const fieldName = duplicateType === 'email' ? 'email address' : 'mobile number';
  const baseMessage = `A ${entityType} with this ${fieldName} already exists.`;
  
  if (existingName && createdDate) {
    return `${baseMessage} (${existingName}, created on ${createdDate})`;
  } else if (existingName) {
    return `${baseMessage} (${existingName})`;
  }
  
  return baseMessage;
}

/**
 * Get suggestions for resolving duplicate issues
 */
export function getDuplicateResolutionSuggestions(duplicateType: 'email' | 'mobile'): string[] {
  if (duplicateType === 'email') {
    return [
      'Check if this person is already in the system',
      'Use a different email address (work vs personal)',
      'Add a number or modifier to the email (e.g., john.doe+1@email.com)',
      'Contact the person to confirm their correct email address'
    ];
  } else {
    return [
      'Check if this person is already in the system',
      'Verify the mobile number is correct',
      'Use an alternative phone number if available',
      'Contact the person to confirm their correct mobile number'
    ];
  }
}

/**
 * Format phone number for display
 */
export function formatPhoneNumber(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  
  if (normalized.length === 10) {
    // Format as (XXX) XXX-XXXX
    return `(${normalized.slice(0, 3)}) ${normalized.slice(3, 6)}-${normalized.slice(6)}`;
  } else if (normalized.length === 11 && normalized.startsWith('1')) {
    // Format as +1 (XXX) XXX-XXXX
    return `+1 (${normalized.slice(1, 4)}) ${normalized.slice(4, 7)}-${normalized.slice(7)}`;
  }
  
  // Return original if can't format
  return phone;
}

/**
 * Check for potential duplicates in a list (for bulk operations)
 */
export function findPotentialDuplicates<T extends { email: string; mobile: string; name: string }>(
  items: T[]
): Array<{
  item1: T;
  item2: T;
  duplicateType: 'email' | 'mobile';
}> {
  const duplicates: Array<{
    item1: T;
    item2: T;
    duplicateType: 'email' | 'mobile';
  }> = [];

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const item1 = items[i];
      const item2 = items[j];

      if (areEmailsEqual(item1.email, item2.email)) {
        duplicates.push({
          item1,
          item2,
          duplicateType: 'email'
        });
      } else if (arePhoneNumbersEqual(item1.mobile, item2.mobile)) {
        duplicates.push({
          item1,
          item2,
          duplicateType: 'mobile'
        });
      }
    }
  }

  return duplicates;
}
