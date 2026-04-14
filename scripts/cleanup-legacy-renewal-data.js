#!/usr/bin/env node

/**
 * Cleanup Legacy Renewal Data
 * 
 * This script cleans up customers who have renewal dates but only have free services.
 * According to the new business logic, only customers with Training services should have renewal dates.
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

console.log('🧹 Cleaning up legacy renewal data...');
console.log('='.repeat(60));

/**
 * Check if customer has paid services (training)
 */
function customerHasPaidServices(serviceTypes) {
  return serviceTypes.includes('training');
}

/**
 * Find customers with renewal dates but only free services
 */
async function findLegacyRenewalData() {
  console.log('\n🔍 Step 1: Finding customers with legacy renewal data...');
  
  try {
    const { data: customers, error } = await supabase
      .from('customers')
      .select(`
        id, name, next_renewal, payment_type, payment_status,
        customer_service_types(service_type)
      `)
      .not('next_renewal', 'is', null);
    
    if (error) {
      console.error('❌ Failed to fetch customers:', error);
      return [];
    }
    
    console.log(`📊 Found ${customers.length} customers with renewal dates`);
    
    const legacyCustomers = [];
    
    customers.forEach(customer => {
      const serviceTypes = customer.customer_service_types?.map(cst => cst.service_type) || [];
      const hasPaidServices = customerHasPaidServices(serviceTypes);
      
      if (!hasPaidServices) {
        legacyCustomers.push({
          id: customer.id,
          name: customer.name,
          serviceTypes: serviceTypes,
          nextRenewal: customer.next_renewal,
          paymentType: customer.payment_type,
          paymentStatus: customer.payment_status
        });
      }
    });
    
    console.log(`⚠️  Found ${legacyCustomers.length} customers with renewal data but only free services:`);
    legacyCustomers.forEach(customer => {
      console.log(`   • ${customer.name}: ${customer.serviceTypes.join(', ')} (renewal: ${customer.nextRenewal})`);
    });
    
    return legacyCustomers;
  } catch (error) {
    console.error('❌ Error finding legacy data:', error);
    return [];
  }
}

/**
 * Clean up legacy renewal data
 */
async function cleanupLegacyData(legacyCustomers, dryRun = true) {
  console.log(`\n🧹 Step 2: ${dryRun ? 'DRY RUN - ' : ''}Cleaning up legacy renewal data...`);
  
  if (legacyCustomers.length === 0) {
    console.log('✅ No legacy data to clean up!');
    return true;
  }
  
  if (dryRun) {
    console.log('📋 DRY RUN - The following changes would be made:');
    legacyCustomers.forEach(customer => {
      console.log(`   • ${customer.name}: Clear next_renewal, payment_type, payment_status`);
    });
    console.log('\n💡 To actually perform the cleanup, run with --execute flag');
    return true;
  }
  
  try {
    let successCount = 0;
    let errorCount = 0;
    
    for (const customer of legacyCustomers) {
      console.log(`🔄 Cleaning up ${customer.name}...`);
      
      const { error } = await supabase
        .from('customers')
        .update({
          next_renewal: null,
          payment_type: null,
          payment_status: null
        })
        .eq('id', customer.id);
      
      if (error) {
        console.error(`❌ Failed to clean up ${customer.name}:`, error);
        errorCount++;
      } else {
        console.log(`✅ Cleaned up ${customer.name}`);
        successCount++;
      }
    }
    
    console.log(`\n📊 Cleanup Summary:`);
    console.log(`   • Successfully cleaned: ${successCount}`);
    console.log(`   • Errors: ${errorCount}`);
    
    return errorCount === 0;
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    return false;
  }
}

/**
 * Verify the cleanup
 */
async function verifyCleanup() {
  console.log('\n✅ Step 3: Verifying cleanup...');
  
  try {
    const { data: customers, error } = await supabase
      .from('customers')
      .select(`
        id, name, next_renewal,
        customer_service_types(service_type)
      `)
      .not('next_renewal', 'is', null);
    
    if (error) {
      console.error('❌ Failed to verify cleanup:', error);
      return false;
    }
    
    console.log(`📊 Customers with renewal dates after cleanup: ${customers.length}`);
    
    const remainingLegacy = [];
    
    customers.forEach(customer => {
      const serviceTypes = customer.customer_service_types?.map(cst => cst.service_type) || [];
      const hasPaidServices = customerHasPaidServices(serviceTypes);
      
      if (!hasPaidServices) {
        remainingLegacy.push({
          name: customer.name,
          serviceTypes: serviceTypes
        });
      } else {
        console.log(`✅ ${customer.name}: ${serviceTypes.join(', ')} (valid renewal)`);
      }
    });
    
    if (remainingLegacy.length > 0) {
      console.log(`❌ Still found ${remainingLegacy.length} customers with invalid renewal data:`);
      remainingLegacy.forEach(customer => {
        console.log(`   • ${customer.name}: ${customer.serviceTypes.join(', ')}`);
      });
      return false;
    } else {
      console.log('🎉 All customers with renewal dates now have paid services (training)!');
      return true;
    }
  } catch (error) {
    console.error('❌ Error during verification:', error);
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);
  const executeCleanup = args.includes('--execute');
  
  if (!executeCleanup) {
    console.log('🔍 Running in DRY RUN mode. Use --execute to actually perform cleanup.');
  }
  
  try {
    // Step 1: Find legacy data
    const legacyCustomers = await findLegacyRenewalData();
    
    // Step 2: Clean up (dry run or actual)
    const cleanupSuccess = await cleanupLegacyData(legacyCustomers, !executeCleanup);
    
    if (executeCleanup && cleanupSuccess) {
      // Step 3: Verify cleanup
      await verifyCleanup();
    }
    
    console.log('\n🏁 Cleanup process completed!');
    
    if (!executeCleanup && legacyCustomers.length > 0) {
      console.log('\n💡 Next steps:');
      console.log('   1. Review the customers listed above');
      console.log('   2. Run with --execute flag to perform the cleanup');
      console.log('   3. Test the Renewals page to ensure it only shows training customers');
    }
    
  } catch (error) {
    console.error('❌ Cleanup process failed:', error);
    process.exit(1);
  }
}

// Run the script
main();
