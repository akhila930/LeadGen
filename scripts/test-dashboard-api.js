#!/usr/bin/env node

/**
 * Test Dashboard API Script
 * This script tests the dashboard API endpoints to ensure they work correctly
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
  console.error('Required: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

// Create Supabase client (same as frontend)
const supabase = createClient(supabaseUrl, supabaseAnonKey);

console.log('🧪 Testing Dashboard API...\n');

async function testServiceTypeDistribution() {
  console.log('🔸 Testing Service Type Distribution API...\n');
  
  try {
    // Test direct query approach (simulating the API service)
    console.log('📊 Testing direct query approach:');
    
    // Test simple queries first
    const { data: simpleLeadTypes, error: simpleLeadError } = await supabase
      .from('lead_service_types')
      .select('service_type');

    const { data: simpleCustomerTypes, error: simpleCustomerError } = await supabase
      .from('customer_service_types')
      .select('service_type');

    console.log('Simple lead types:', simpleLeadTypes?.length, simpleLeadError?.message);
    console.log('Simple customer types:', simpleCustomerTypes?.length, simpleCustomerError?.message);

    // Test join queries
    const { data: leadTypes, error: leadError } = await supabase
      .from('lead_service_types')
      .select('service_type, leads(created_by, assigned_to)');

    const { data: customerTypes, error: customerError } = await supabase
      .from('customer_service_types')
      .select('service_type, customers(created_by, assigned_to)');
    
    if (leadError) {
      console.log('❌ Lead types query error:', leadError.message);
    } else {
      console.log(`✅ Lead types fetched: ${leadTypes?.length || 0} records`);
      console.log('Sample lead types:', leadTypes?.slice(0, 3));
    }
    
    if (customerError) {
      console.log('❌ Customer types query error:', customerError.message);
    } else {
      console.log(`✅ Customer types fetched: ${customerTypes?.length || 0} records`);
      console.log('Sample customer types:', customerTypes?.slice(0, 3));
    }
    
    // Aggregate the data
    const allTypes = [...(leadTypes || []), ...(customerTypes || [])];
    const distribution = allTypes.reduce((acc, item) => {
      if (item.service_type) {
        acc[item.service_type] = (acc[item.service_type] || 0) + 1;
      }
      return acc;
    }, {});
    
    const result = Object.entries(distribution)
      .map(([serviceType, count]) => ({
        serviceType,
        count
      }))
      .sort((a, b) => b.count - a.count);
    
    console.log('\n📈 Service Type Distribution (All Data):');
    result.forEach(item => {
      console.log(`  - ${item.serviceType}: ${item.count}`);
    });
    
    // Test with admin filter
    console.log('\n🔸 Testing with admin filter...');
    const adminId = '3142edc8-29f5-4e31-80a8-ca3336734381'; // Developer user ID
    
    // Test admin filtering in memory
    const filteredLeadTypes = leadTypes?.filter(item =>
      item.leads && (
        item.leads.created_by === adminId ||
        item.leads.assigned_to === adminId
      )
    ) || [];

    const filteredCustomerTypes = customerTypes?.filter(item =>
      item.customers && (
        item.customers.created_by === adminId ||
        item.customers.assigned_to === adminId
      )
    ) || [];
    
    console.log(`✅ Filtered lead types: ${filteredLeadTypes.length} records`);
    console.log(`✅ Filtered customer types: ${filteredCustomerTypes.length} records`);
    
    const filteredAllTypes = [...(filteredLeadTypes || []), ...(filteredCustomerTypes || [])];
    const filteredDistribution = filteredAllTypes.reduce((acc, item) => {
      if (item.service_type) {
        acc[item.service_type] = (acc[item.service_type] || 0) + 1;
      }
      return acc;
    }, {});
    
    const filteredResult = Object.entries(filteredDistribution)
      .map(([serviceType, count]) => ({
        serviceType,
        count
      }))
      .sort((a, b) => b.count - a.count);
    
    console.log(`\n📈 Service Type Distribution (Admin ${adminId}):`);
    filteredResult.forEach(item => {
      console.log(`  - ${item.serviceType}: ${item.count}`);
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

async function testRPCFunction() {
  console.log('\n🔸 Testing RPC Function...\n');
  
  try {
    const { data, error } = await supabase.rpc('get_service_type_distribution', {
      user_id: '3142edc8-29f5-4e31-80a8-ca3336734381'
    });
    
    if (error) {
      console.log('❌ RPC function error:', error.message);
    } else {
      console.log('✅ RPC function works!');
      console.log('📊 RPC result:', data);
    }
  } catch (error) {
    console.log('❌ RPC function test failed:', error.message);
  }
}

async function main() {
  try {
    await testServiceTypeDistribution();
    await testRPCFunction();
    
    console.log('\n✅ Dashboard API tests complete!');
    
  } catch (error) {
    console.error('❌ Test script failed:', error.message);
    process.exit(1);
  }
}

main();
