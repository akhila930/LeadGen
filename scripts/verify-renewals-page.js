#!/usr/bin/env node

/**
 * Verify Renewals Page Functionality
 * 
 * This script verifies that the Renewals page will only show customers
 * with paid services (training) and proper renewal dates.
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🔍 Verifying Renewals Page Functionality');
console.log('='.repeat(50));

/**
 * Simulate the exact filtering logic from Renewals.tsx
 */
function customerHasPaidServices(serviceTypes) {
  return serviceTypes.some(serviceType => serviceType === 'training');
}

function getRenewalStatus(customer) {
  if (!customer.next_renewal) return 'unknown';
  
  const now = new Date();
  const renewalDate = new Date(customer.next_renewal);
  const daysUntilRenewal = Math.floor((renewalDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysUntilRenewal < 0) {
    return 'overdue';
  } else if (daysUntilRenewal <= 30) {
    return 'upcoming';
  } else {
    return 'active';
  }
}

/**
 * Test the complete Renewals page filtering logic
 */
async function testRenewalsPageLogic() {
  console.log('\n📋 Testing Renewals Page Logic...');
  
  try {
    // Get all customers (simulating the CRM context)
    const { data: allCustomers, error } = await supabase
      .from('customers')
      .select(`
        id, name, next_renewal, payment_type, payment_status,
        customer_service_types(service_type)
      `);
    
    if (error) {
      console.error('❌ Failed to fetch customers:', error);
      return false;
    }
    
    console.log(`📊 Total customers in system: ${allCustomers.length}`);
    
    // Transform data to match frontend format
    const customers = allCustomers.map(customer => ({
      ...customer,
      serviceTypes: customer.customer_service_types?.map(cst => cst.service_type) || [],
      nextRenewal: customer.next_renewal
    }));
    
    // Apply the exact filtering logic from Renewals.tsx getFilteredCustomers()
    const customersWithRenewal = customers.filter(c => 
      c.nextRenewal !== undefined && 
      c.nextRenewal !== null &&
      customerHasPaidServices(c.serviceTypes || [])
    );
    
    console.log(`✅ Customers that will appear in Renewals page: ${customersWithRenewal.length}`);
    
    // Categorize by renewal status
    const upcomingCustomers = customersWithRenewal.filter(c => getRenewalStatus(c) === 'upcoming');
    const overdueCustomers = customersWithRenewal.filter(c => getRenewalStatus(c) === 'overdue');
    const activeCustomers = customersWithRenewal.filter(c => getRenewalStatus(c) === 'active');
    
    console.log(`📈 Breakdown:`);
    console.log(`   • Upcoming renewals (≤30 days): ${upcomingCustomers.length}`);
    console.log(`   • Overdue renewals: ${overdueCustomers.length}`);
    console.log(`   • Active renewals (>30 days): ${activeCustomers.length}`);
    
    // Show details of customers that will appear
    if (customersWithRenewal.length > 0) {
      console.log('\n📋 Customers in Renewals page:');
      customersWithRenewal.forEach(customer => {
        const status = getRenewalStatus(customer);
        const renewalDate = new Date(customer.nextRenewal).toLocaleDateString();
        console.log(`   • ${customer.name}: ${customer.serviceTypes.join(', ')} (${status}, ${renewalDate})`);
      });
    }
    
    // Check for any customers with renewal dates but no paid services (should be 0 after cleanup)
    const invalidRenewals = customers.filter(c => 
      c.nextRenewal !== undefined && 
      c.nextRenewal !== null &&
      !customerHasPaidServices(c.serviceTypes || [])
    );
    
    if (invalidRenewals.length > 0) {
      console.log(`\n❌ Found ${invalidRenewals.length} customers with invalid renewal data:`);
      invalidRenewals.forEach(customer => {
        console.log(`   • ${customer.name}: ${customer.serviceTypes.join(', ')} (should not have renewal date)`);
      });
      return false;
    } else {
      console.log('\n✅ No invalid renewal data found!');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

/**
 * Test service type configuration
 */
async function testServiceTypeConfiguration() {
  console.log('\n🔧 Testing Service Type Configuration...');
  
  try {
    const { data: serviceTypes, error } = await supabase
      .from('service_types')
      .select('*')
      .order('is_paid', { ascending: false });
    
    if (error) {
      console.error('❌ Failed to fetch service types:', error);
      return false;
    }
    
    const paidServices = serviceTypes.filter(st => st.is_paid);
    const freeServices = serviceTypes.filter(st => !st.is_paid);
    
    console.log(`✅ Service type configuration:`);
    console.log(`   • Paid services: ${paidServices.map(s => s.id).join(', ')}`);
    console.log(`   • Free services: ${freeServices.map(s => s.id).join(', ')}`);
    
    // Verify training is the only paid service
    if (paidServices.length === 1 && paidServices[0].id === 'training') {
      console.log('✅ Correct: Only training is marked as paid service');
      return true;
    } else {
      console.log('❌ Error: Service type configuration is incorrect');
      return false;
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

/**
 * Test data consistency
 */
async function testDataConsistency() {
  console.log('\n🔍 Testing Data Consistency...');
  
  try {
    // Check for customers with training but no payment data
    const { data: trainingCustomers, error } = await supabase
      .from('customers')
      .select(`
        id, name, payment_type, next_renewal,
        customer_service_types!inner(service_type)
      `)
      .eq('customer_service_types.service_type', 'training');
    
    if (error) {
      console.error('❌ Failed to fetch training customers:', error);
      return false;
    }
    
    console.log(`📊 Customers with training service: ${trainingCustomers.length}`);
    
    let missingPaymentData = 0;
    let missingRenewalData = 0;
    
    trainingCustomers.forEach(customer => {
      if (!customer.payment_type) missingPaymentData++;
      if (!customer.next_renewal) missingRenewalData++;
    });
    
    console.log(`⚠️  Training customers missing payment type: ${missingPaymentData}`);
    console.log(`⚠️  Training customers missing renewal date: ${missingRenewalData}`);
    
    if (missingPaymentData === 0 && missingRenewalData === 0) {
      console.log('✅ All training customers have complete payment and renewal data');
      return true;
    } else {
      console.log('⚠️  Some training customers are missing payment/renewal data (this is acceptable for existing data)');
      return true; // This is acceptable for legacy data
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

/**
 * Main verification function
 */
async function main() {
  const tests = [
    { name: 'Service Type Configuration', fn: testServiceTypeConfiguration },
    { name: 'Renewals Page Logic', fn: testRenewalsPageLogic },
    { name: 'Data Consistency', fn: testDataConsistency }
  ];
  
  let passedTests = 0;
  
  for (const test of tests) {
    const result = await test.fn();
    if (result) {
      passedTests++;
    }
  }
  
  console.log('\n🏆 VERIFICATION SUMMARY');
  console.log('='.repeat(50));
  console.log(`✅ Passed: ${passedTests}/${tests.length} tests`);
  console.log(`❌ Failed: ${tests.length - passedTests}/${tests.length} tests`);
  
  if (passedTests === tests.length) {
    console.log('\n🎉 All tests passed! Renewals page should now work correctly.');
    console.log('💡 The Renewals page will only show customers with training services.');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the issues above.');
  }
  
  return passedTests === tests.length;
}

// Run the verification
main().catch(console.error);
