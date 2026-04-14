#!/usr/bin/env node

/**
 * Database Inspector Script
 * This script connects to Supabase and inspects the database structure,
 * sample data, and RLS policies to help debug dashboard issues.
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

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Create Supabase client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🔍 Database Inspector Starting...\n');

async function inspectTables() {
  console.log('📊 TABLE STRUCTURES AND SAMPLE DATA\n');
  
  const tables = [
    'users',
    'leads', 
    'lead_service_types',
    'customers',
    'customer_service_types',
    'service_types'
  ];

  for (const table of tables) {
    console.log(`\n🔸 TABLE: ${table.toUpperCase()}`);
    console.log('─'.repeat(50));
    
    try {
      // Get table structure
      const { data: structure, error: structError } = await supabase
        .rpc('get_table_structure', { table_name: table });
      
      if (structError) {
        console.log('⚠️  Could not get structure via RPC, trying direct query...');
        
        // Fallback: Get column info from information_schema
        const { data: columns, error: colError } = await supabase
          .from('information_schema.columns')
          .select('column_name, data_type, is_nullable')
          .eq('table_name', table)
          .eq('table_schema', 'public');
          
        if (!colError && columns) {
          console.log('📋 Columns:');
          columns.forEach(col => {
            console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'YES' ? '(nullable)' : '(not null)'}`);
          });
        }
      } else if (structure) {
        console.log('📋 Structure:', structure);
      }
      
      // Get sample data (limit 3 rows)
      const { data: sampleData, error: dataError } = await supabase
        .from(table)
        .select('*')
        .limit(3);
        
      if (dataError) {
        console.log(`❌ Error fetching sample data: ${dataError.message}`);
      } else {
        console.log(`📄 Sample Data (${(sampleData && sampleData.length) || 0} rows):`);
        if (sampleData && sampleData.length > 0) {
          sampleData.forEach((row, index) => {
            console.log(`  Row ${index + 1}:`, JSON.stringify(row, null, 2));
          });
        } else {
          console.log('  No data found');
        }
      }
      
      // Get row count
      const { count, error: countError } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
        
      if (!countError) {
        console.log(`📊 Total rows: ${count}`);
      }
      
    } catch (error) {
      console.log(`❌ Error inspecting table ${table}:`, error.message);
    }
  }
}

async function inspectServiceTypes() {
  console.log('\n\n🎯 SERVICE TYPES ANALYSIS\n');
  console.log('─'.repeat(50));
  
  try {
    // Check service_types reference table
    const { data: serviceTypes, error: stError } = await supabase
      .from('service_types')
      .select('*');
      
    console.log('📋 Available Service Types:');
    if (serviceTypes) {
      serviceTypes.forEach(st => {
        console.log(`  - ${st.id}: ${st.display_name} (active: ${st.is_active})`);
      });
    }
    
    // Check lead service types distribution
    const { data: leadServiceDist, error: lsdError } = await supabase
      .from('lead_service_types')
      .select('service_type')
      .then(result => {
        if (result.data) {
          const distribution = result.data.reduce((acc, item) => {
            acc[item.service_type] = (acc[item.service_type] || 0) + 1;
            return acc;
          }, {});
          return { data: distribution, error: result.error };
        }
        return result;
      });
      
    console.log('\n📊 Lead Service Types Distribution:');
    if (leadServiceDist) {
      Object.entries(leadServiceDist).forEach(([type, count]) => {
        console.log(`  - ${type}: ${count}`);
      });
    }
    
    // Check customer service types distribution
    const { data: customerServiceDist, error: csdError } = await supabase
      .from('customer_service_types')
      .select('service_type')
      .then(result => {
        if (result.data) {
          const distribution = result.data.reduce((acc, item) => {
            acc[item.service_type] = (acc[item.service_type] || 0) + 1;
            return acc;
          }, {});
          return { data: distribution, error: result.error };
        }
        return result;
      });
      
    console.log('\n📊 Customer Service Types Distribution:');
    if (customerServiceDist) {
      Object.entries(customerServiceDist).forEach(([type, count]) => {
        console.log(`  - ${type}: ${count}`);
      });
    }
    
  } catch (error) {
    console.log('❌ Error analyzing service types:', error.message);
  }
}

async function inspectRLS() {
  console.log('\n\n🔒 RLS POLICIES ANALYSIS\n');
  console.log('─'.repeat(50));
  
  try {
    // Query RLS policies
    const { data: policies, error: polError } = await supabase
      .from('pg_policies')
      .select('schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check')
      .eq('schemaname', 'public');
      
    if (policies && policies.length > 0) {
      console.log('📋 RLS Policies:');
      policies.forEach(policy => {
        console.log(`\n  🔸 ${policy.tablename}.${policy.policyname}`);
        console.log(`     Command: ${policy.cmd}`);
        console.log(`     Roles: ${policy.roles}`);
        console.log(`     Condition: ${policy.qual || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No RLS policies found or unable to access pg_policies');
    }
    
    // Check if RLS is enabled on tables
    const tables = ['leads', 'customers', 'lead_service_types', 'customer_service_types'];
    console.log('\n📊 RLS Status:');
    
    for (const table of tables) {
      const { data: rlsStatus, error: rlsError } = await supabase
        .from('pg_class')
        .select('relname, relrowsecurity')
        .eq('relname', table)
        .single();
        
      if (rlsStatus) {
        console.log(`  - ${table}: ${rlsStatus.relrowsecurity ? 'ENABLED' : 'DISABLED'}`);
      }
    }
    
  } catch (error) {
    console.log('❌ Error checking RLS policies:', error.message);
  }
}

async function testServiceDistributionQuery() {
  console.log('\n\n🧪 TESTING SERVICE DISTRIBUTION QUERY\n');
  console.log('─'.repeat(50));
  
  try {
    // Test the exact query used in the dashboard
    const query = `
      WITH visible_leads AS (
        SELECT l.id
        FROM leads l
        WHERE 1=1
      ),
      visible_customers AS (
        SELECT c.id
        FROM customers c
        WHERE 1=1
      )
      SELECT 
        service_type as "serviceType", 
        COUNT(*) as count
      FROM (
        SELECT lst.service_type 
        FROM lead_service_types lst
        JOIN visible_leads vl ON lst.lead_id = vl.id
        UNION ALL 
        SELECT cst.service_type 
        FROM customer_service_types cst
        JOIN visible_customers vc ON cst.customer_id = vc.id
      ) as accessible_service_types
      WHERE service_type IS NOT NULL
      GROUP BY service_type
      ORDER BY count DESC;
    `;
    
    const { data: result, error } = await supabase.rpc('execute_sql', { sql_query: query });
    
    if (error) {
      console.log('❌ Query failed, trying alternative approach...');
      
      // Alternative: Direct aggregation
      const { data: leadTypes } = await supabase
        .from('lead_service_types')
        .select('service_type');
        
      const { data: customerTypes } = await supabase
        .from('customer_service_types')
        .select('service_type');
        
      const allTypes = [...(leadTypes || []), ...(customerTypes || [])];
      const distribution = allTypes.reduce((acc, item) => {
        if (item.service_type) {
          acc[item.service_type] = (acc[item.service_type] || 0) + 1;
        }
        return acc;
      }, {});
      
      console.log('📊 Service Distribution (alternative method):');
      Object.entries(distribution).forEach(([type, count]) => {
        console.log(`  - ${type}: ${count}`);
      });
      
    } else {
      console.log('✅ Query successful:');
      console.log(result);
    }
    
  } catch (error) {
    console.log('❌ Error testing query:', error.message);
  }
}

async function main() {
  try {
    await inspectTables();
    await inspectServiceTypes();
    await inspectRLS();
    await testServiceDistributionQuery();
    
    console.log('\n\n✅ Database inspection complete!');
    
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

main();
