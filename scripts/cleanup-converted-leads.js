#!/usr/bin/env node

/**
 * Cleanup Converted Leads
 * 
 * This script handles the foreign key constraint issue by cleaning up
 * leads that have already been converted to customers
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.dirname(__dirname);

// Load environment variables
dotenv.config({ path: path.join(projectRoot, '.env.local') });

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

console.log('🧹 Cleaning Up Converted Leads');
console.log('='.repeat(50));

/**
 * Check current state
 */
async function checkCurrentState() {
  try {
    console.log('🔍 Checking current state...');
    
    // Count leads with converted status
    const { data: convertedLeads, error: convertedError } = await supabase
      .from('leads')
      .select('id, name, status')
      .eq('status', 'converted');
    
    if (convertedError) {
      console.error('❌ Error checking converted leads:', convertedError);
      return false;
    }
    
    // Count leads that have corresponding customers
    const { data: leadsWithCustomers, error: customersError } = await supabase
      .from('leads')
      .select(`
        id, 
        name,
        customers!inner(id, name)
      `);
    
    if (customersError) {
      console.error('❌ Error checking leads with customers:', customersError);
      return false;
    }
    
    console.log(`📊 Current state:`);
    console.log(`   Leads with 'converted' status: ${convertedLeads?.length || 0}`);
    console.log(`   Leads with corresponding customers: ${leadsWithCustomers?.length || 0}`);
    
    if (convertedLeads && convertedLeads.length > 0) {
      console.log(`📋 Converted leads:`);
      convertedLeads.forEach(lead => {
        console.log(`   - ${lead.name} (${lead.id})`);
      });
    }
    
    if (leadsWithCustomers && leadsWithCustomers.length > 0) {
      console.log(`📋 Leads with customers:`);
      leadsWithCustomers.forEach(lead => {
        console.log(`   - ${lead.name} (${lead.id}) → Customer: ${lead.customers[0]?.name}`);
      });
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error checking current state:', error);
    return false;
  }
}

/**
 * Apply the cleanup migration
 */
async function applyCleanup() {
  try {
    console.log('\n🔧 Applying cleanup migration...');
    
    // Read the cleanup SQL
    const cleanupPath = path.join(projectRoot, 'supabase-migration', '11-cleanup-converted-leads.sql');
    const cleanupSQL = readFileSync(cleanupPath, 'utf8');
    
    console.log('📝 Cleanup SQL loaded');
    console.log('🔄 Executing cleanup...');
    
    // Since we can't use rpc, we'll execute the key parts manually
    
    // Step 1: Delete leads that have corresponding customers
    console.log('🗑️ Deleting leads that have corresponding customers...');
    const { error: deleteError } = await supabase
      .rpc('delete_converted_leads');
    
    if (deleteError) {
      console.log('⚠️ RPC function not available, trying direct approach...');
      
      // Get leads that have customers
      const { data: leadsToDelete } = await supabase
        .from('leads')
        .select(`
          id,
          customers!inner(id)
        `);
      
      if (leadsToDelete && leadsToDelete.length > 0) {
        console.log(`🗑️ Found ${leadsToDelete.length} leads to delete`);
        
        for (const lead of leadsToDelete) {
          const { error } = await supabase
            .from('leads')
            .delete()
            .eq('id', lead.id);
          
          if (error) {
            console.error(`❌ Error deleting lead ${lead.id}:`, error);
          } else {
            console.log(`✅ Deleted lead ${lead.id}`);
          }
        }
      }
    }
    
    // Step 2: Delete any remaining leads with 'converted' status
    console.log('🗑️ Deleting leads with converted status...');
    const { error: convertedDeleteError } = await supabase
      .from('leads')
      .delete()
      .eq('status', 'converted');
    
    if (convertedDeleteError) {
      console.error('❌ Error deleting converted leads:', convertedDeleteError);
    } else {
      console.log('✅ Deleted leads with converted status');
    }
    
    console.log('✅ Cleanup completed!');
    return true;
    
  } catch (error) {
    console.error('❌ Error applying cleanup:', error);
    return false;
  }
}

/**
 * Verify cleanup
 */
async function verifyCleanup() {
  try {
    console.log('\n🔍 Verifying cleanup...');
    
    // Check for remaining converted leads
    const { data: remainingConverted } = await supabase
      .from('leads')
      .select('id')
      .eq('status', 'converted');
    
    // Check for remaining leads with customers
    const { data: remainingWithCustomers } = await supabase
      .from('leads')
      .select(`
        id,
        customers!inner(id)
      `);
    
    console.log(`📊 After cleanup:`);
    console.log(`   Leads with 'converted' status: ${remainingConverted?.length || 0}`);
    console.log(`   Leads with corresponding customers: ${remainingWithCustomers?.length || 0}`);
    
    const success = (remainingConverted?.length || 0) === 0 && (remainingWithCustomers?.length || 0) === 0;
    
    if (success) {
      console.log('🎉 SUCCESS: All converted leads have been cleaned up!');
    } else {
      console.log('⚠️ Some converted leads may still exist');
    }
    
    return success;
    
  } catch (error) {
    console.error('❌ Error verifying cleanup:', error);
    return false;
  }
}

/**
 * Provide manual instructions
 */
function provideManualInstructions() {
  console.log('\n📋 MANUAL CLEANUP INSTRUCTIONS:');
  console.log('='.repeat(40));
  
  console.log('\n1. 🔧 Go to Supabase Dashboard → SQL Editor');
  console.log('\n2. 📝 Run this SQL to clean up:');
  console.log('```sql');
  console.log('-- Delete leads that have corresponding customers');
  console.log('DELETE FROM public.leads');
  console.log('WHERE id IN (');
  console.log('    SELECT l.id');
  console.log('    FROM public.leads l');
  console.log('    INNER JOIN public.customers c ON c.lead_id = l.id');
  console.log(');');
  console.log('');
  console.log('-- Delete any remaining converted leads');
  console.log("DELETE FROM public.leads WHERE status = 'converted';");
  console.log('```');
  
  console.log('\n3. 🔄 Then run the updated conversion function:');
  console.log('   Copy from: supabase-migration/11-cleanup-converted-leads.sql');
  
  console.log('\n4. ✅ Test conversion:');
  console.log('   • Convert a lead to customer');
  console.log('   • Lead should disappear completely');
  console.log('   • No foreign key constraint errors');
}

/**
 * Main function
 */
async function main() {
  try {
    const stateCheck = await checkCurrentState();
    
    if (!stateCheck) {
      console.log('❌ Could not check current state');
      provideManualInstructions();
      return;
    }
    
    const cleanupSuccess = await applyCleanup();
    const verifySuccess = await verifyCleanup();
    
    console.log('\n📊 RESULTS:');
    console.log('='.repeat(20));
    console.log(`State Check: ${stateCheck ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`Cleanup: ${cleanupSuccess ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`Verification: ${verifySuccess ? '✅ SUCCESS' : '❌ FAILED'}`);
    
    if (stateCheck && cleanupSuccess && verifySuccess) {
      console.log('\n🎉 CLEANUP COMPLETED SUCCESSFULLY!');
      console.log('✅ All converted leads have been removed');
      console.log('✅ Foreign key constraints resolved');
      console.log('✅ Lead conversion should now work properly');
      
      console.log('\n🚀 NEXT STEPS:');
      console.log('1. Test lead conversion in the application');
      console.log('2. Verify leads disappear completely after conversion');
      console.log('3. Check that customers appear in customers page');
    } else {
      console.log('\n⚠️ MANUAL INTERVENTION REQUIRED');
      provideManualInstructions();
    }
    
  } catch (error) {
    console.error('❌ Script failed:', error);
    provideManualInstructions();
  }
}

// Run the script
main();
