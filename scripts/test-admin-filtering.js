#!/usr/bin/env node

/**
 * Test Admin Filtering Script
 * This script tests the admin filtering functionality for leads and customers
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', '.env.local');
dotenv.config({ path: envPath });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey);

console.log('🧪 Testing Admin Filtering...\n');

async function testAdminFiltering() {
  try {
    // Authenticate first
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'developer@example.com',
      password: 'password123'
    });
    
    if (authError) {
      console.log('❌ Authentication failed:', authError.message);
      return false;
    }
    
    console.log('✅ Authentication successful!');
    
    // Test getting all leads and customers
    console.log('\n📊 Testing all data:');
    
    const { data: allLeads, error: allLeadsError } = await supabase
      .from('leads')
      .select('id, name, created_by, assigned_to');
      
    const { data: allCustomers, error: allCustomersError } = await supabase
      .from('customers')
      .select('id, name, created_by, assigned_to');
    
    if (allLeadsError) {
      console.log('❌ All leads error:', allLeadsError.message);
    } else {
      console.log(`✅ All leads: ${allLeads?.length || 0}`);
      console.log('Sample leads:', allLeads?.slice(0, 3).map(l => ({ 
        name: l.name, 
        created_by: l.created_by, 
        assigned_to: l.assigned_to 
      })));
    }
    
    if (allCustomersError) {
      console.log('❌ All customers error:', allCustomersError.message);
    } else {
      console.log(`✅ All customers: ${allCustomers?.length || 0}`);
      console.log('Sample customers:', allCustomers?.slice(0, 3).map(c => ({ 
        name: c.name, 
        created_by: c.created_by, 
        assigned_to: c.assigned_to 
      })));
    }
    
    // Test filtering by specific admin
    const adminId = '3142edc8-29f5-4e31-80a8-ca3336734381'; // Developer user ID
    console.log(`\n🔸 Testing admin filtering for: ${adminId}`);
    
    const { data: filteredLeads, error: filteredLeadsError } = await supabase
      .from('leads')
      .select('id, name, created_by, assigned_to')
      .or(`created_by.eq.${adminId},assigned_to.eq.${adminId}`);
      
    const { data: filteredCustomers, error: filteredCustomersError } = await supabase
      .from('customers')
      .select('id, name, created_by, assigned_to')
      .or(`created_by.eq.${adminId},assigned_to.eq.${adminId}`);
    
    if (filteredLeadsError) {
      console.log('❌ Filtered leads error:', filteredLeadsError.message);
    } else {
      console.log(`✅ Filtered leads: ${filteredLeads?.length || 0}`);
      console.log('Sample filtered leads:', filteredLeads?.slice(0, 3).map(l => ({ 
        name: l.name, 
        created_by: l.created_by, 
        assigned_to: l.assigned_to 
      })));
    }
    
    if (filteredCustomersError) {
      console.log('❌ Filtered customers error:', filteredCustomersError.message);
    } else {
      console.log(`✅ Filtered customers: ${filteredCustomers?.length || 0}`);
      console.log('Sample filtered customers:', filteredCustomers?.slice(0, 3).map(c => ({ 
        name: c.name, 
        created_by: c.created_by, 
        assigned_to: c.assigned_to 
      })));
    }
    
    // Calculate metrics
    const totalLeads = filteredLeads?.length || 0;
    const totalCustomers = filteredCustomers?.length || 0;
    const conversionRate = totalLeads > 0 ? Math.round((totalCustomers / totalLeads) * 100) : 0;
    
    console.log('\n📈 Calculated Metrics:');
    console.log(`  Total Leads: ${totalLeads}`);
    console.log(`  Total Customers: ${totalCustomers}`);
    console.log(`  Conversion Rate: ${conversionRate}%`);
    
    return true;
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

async function main() {
  const success = await testAdminFiltering();
  
  if (success) {
    console.log('\n✅ Admin filtering test complete!');
  } else {
    console.log('\n❌ Admin filtering test failed!');
    process.exit(1);
  }
}

main();
