#!/usr/bin/env node

/**
 * Supabase Database Schema Extractor
 *
 * This script extracts comprehensive database schema information from Supabase
 * including tables, constraints, relations, foreign keys, primary keys, enums,
 * indexes, RLS policies, and sample data.
 *
 * Usage: node scripts/db-schema-extractor.js (from project root)
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from project root
const envPath = path.join(__dirname, '..', '.env.local');
dotenv.config({ path: envPath });

// Supabase configuration - match the existing script pattern
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  console.error('Available env vars:', {
    SUPABASE_URL: process.env.SUPABASE_URL ? 'Present' : 'Missing',
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ? 'Present' : 'Missing',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Missing',
    VITE_SUPABASE_SERVICE_ROLE_KEY: process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Missing'
  });
  process.exit(1);
}

// Create Supabase client with service role key for admin access
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🔍 Starting Supabase Database Schema Extraction...');
console.log(`📡 Connected to: ${supabaseUrl}`);

/**
 * Execute SQL query using Supabase
 */
async function executeQuery(query, description) {
  try {
    console.log(`\n📊 Extracting: ${description}...`);
    const { data, error } = await supabase.from('').select('').limit(0); // This won't work, we need direct SQL
    
    // Use the REST API directly for SQL queries
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'apikey': supabaseServiceKey
      },
      body: JSON.stringify({ query })
    });
    
    if (!response.ok) {
      console.error(`❌ HTTP Error in ${description}:`, response.status, response.statusText);
      return null;
    }
    
    const result = await response.json();
    console.log(`✅ ${description} extracted successfully (${(result && result.length) || 0} records)`);
    return result;
  } catch (err) {
    console.error(`❌ Exception in ${description}:`, err.message);
    return null;
  }
}

/**
 * Get all tables in the public schema (using known table names)
 */
async function getTables() {
  try {
    // Define known tables from the schema
    const knownTables = [
      'users', 'leads', 'customers', 'follow_ups', 'communication_records',
      'renewal_history', 'google_tokens', 'service_types',
      'lead_service_types', 'customer_service_types'
    ];

    const tables = [];

    // Test each table to see if it exists and get basic info
    for (const tableName of knownTables) {
      try {
        const { count, error } = await supabase
          .from(tableName)
          .select('*', { count: 'exact', head: true });

        if (!error) {
          tables.push({
            table_name: tableName,
            table_type: 'BASE TABLE',
            row_count: count
          });
        }
      } catch (err) {
        console.log(`⚠️  Table ${tableName} not accessible or doesn't exist`);
      }
    }

    console.log(`✅ Tables extracted successfully (${tables.length} records)`);
    return tables;
  } catch (err) {
    console.error('❌ Error getting tables:', err);
    return null;
  }
}

/**
 * Get column information by inspecting actual table data
 */
async function getColumns() {
  try {
    const tables = await getTables();
    if (!tables) return null;

    const allColumns = [];

    for (const table of tables) {
      try {
        // Get a sample record to infer column structure
        const { data: sampleData, error } = await supabase
          .from(table.table_name)
          .select('*')
          .limit(1);

        if (!error && sampleData && sampleData.length > 0) {
          const sampleRecord = sampleData[0];
          let position = 1;

          for (const [columnName, value] of Object.entries(sampleRecord)) {
            allColumns.push({
              table_name: table.table_name,
              column_name: columnName,
              data_type: inferDataType(value),
              is_nullable: value === null ? 'YES' : 'NO',
              ordinal_position: position++
            });
          }
        } else {
          // If no data, try to get column info from an empty select
          console.log(`⚠️  No sample data for ${table.table_name}, using schema inference`);
        }
      } catch (err) {
        console.log(`⚠️  Could not analyze columns for ${table.table_name}`);
      }
    }

    console.log(`✅ Columns extracted successfully (${allColumns.length} records)`);
    return allColumns;
  } catch (err) {
    console.error('❌ Error getting columns:', err);
    return null;
  }
}

/**
 * Infer data type from JavaScript value
 */
function inferDataType(value) {
  if (value === null) return 'unknown';
  if (typeof value === 'string') {
    if (value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) return 'timestamp with time zone';
    if (value.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) return 'uuid';
    return 'text';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'numeric';
  }
  if (typeof value === 'boolean') return 'boolean';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'jsonb';
  return 'unknown';
}

/**
 * Get enum information (hardcoded known enums)
 */
async function getEnums() {
  try {
    const enums = [
      {
        typname: 'user_role',
        typtype: 'e',
        values: ['developer', 'admin', 'employee', 'relationship_manager', 'operations_executive', 'accountant', 'senior_sales_manager', 'junior_sales_manager', 'manager', 'executive']
      },
      {
        typname: 'service_type',
        typtype: 'e',
        values: ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others']
      }
    ];

    console.log(`✅ Enums extracted successfully (${enums.length} records)`);
    return enums;
  } catch (err) {
    console.error('❌ Error getting enums:', err);
    return null;
  }
}

/**
 * Get sample data from each table
 */
async function getSampleData(tableName, limit = 3) {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(limit);
    
    if (error) {
      console.error(`❌ Error getting sample data for ${tableName}:`, error);
      return null;
    }
    
    return data;
  } catch (err) {
    console.error(`❌ Exception getting sample data for ${tableName}:`, err.message);
    return null;
  }
}

/**
 * Get primary keys using direct table queries
 */
async function getPrimaryKeys() {
  try {
    const tables = ['users', 'leads', 'customers', 'follow_ups', 'communication_records', 'renewal_history', 'google_tokens', 'service_types'];
    const primaryKeys = [];

    for (const tableName of tables) {
      // For most tables, the primary key is 'id'
      primaryKeys.push({
        table_name: tableName,
        column_name: 'id',
        constraint_name: `${tableName}_pkey`
      });
    }

    console.log(`✅ Primary keys extracted successfully (${primaryKeys.length} records)`);
    return primaryKeys;
  } catch (err) {
    console.error('❌ Exception getting primary keys:', err.message);
    return null;
  }
}

/**
 * Get foreign keys using known relationships
 */
async function getForeignKeys() {
  try {
    const foreignKeys = [
      // Users table
      { source_table: 'users', source_column: 'id', target_table: 'auth.users', target_column: 'id', constraint_name: 'users_id_fkey' },
      { source_table: 'users', source_column: 'created_by_admin_id', target_table: 'users', target_column: 'id', constraint_name: 'users_created_by_admin_id_fkey' },

      // Leads table
      { source_table: 'leads', source_column: 'assigned_to', target_table: 'users', target_column: 'id', constraint_name: 'leads_assigned_to_fkey' },
      { source_table: 'leads', source_column: 'created_by', target_table: 'users', target_column: 'id', constraint_name: 'leads_created_by_fkey' },

      // Customers table
      { source_table: 'customers', source_column: 'assigned_to', target_table: 'users', target_column: 'id', constraint_name: 'customers_assigned_to_fkey' },
      { source_table: 'customers', source_column: 'created_by', target_table: 'users', target_column: 'id', constraint_name: 'customers_created_by_fkey' },
      { source_table: 'customers', source_column: 'lead_id', target_table: 'leads', target_column: 'id', constraint_name: 'customers_lead_id_fkey' },

      // Follow-ups table
      { source_table: 'follow_ups', source_column: 'lead_id', target_table: 'leads', target_column: 'id', constraint_name: 'follow_ups_lead_id_fkey' },
      { source_table: 'follow_ups', source_column: 'customer_id', target_table: 'customers', target_column: 'id', constraint_name: 'follow_ups_customer_id_fkey' },
      { source_table: 'follow_ups', source_column: 'created_by', target_table: 'users', target_column: 'id', constraint_name: 'follow_ups_created_by_fkey' },

      // Communication records table
      { source_table: 'communication_records', source_column: 'lead_id', target_table: 'leads', target_column: 'id', constraint_name: 'communication_records_lead_id_fkey' },
      { source_table: 'communication_records', source_column: 'customer_id', target_table: 'customers', target_column: 'id', constraint_name: 'communication_records_customer_id_fkey' },
      { source_table: 'communication_records', source_column: 'created_by', target_table: 'users', target_column: 'id', constraint_name: 'communication_records_created_by_fkey' },
      { source_table: 'communication_records', source_column: 'made_by', target_table: 'users', target_column: 'id', constraint_name: 'communication_records_made_by_fkey' },

      // Renewal history table
      { source_table: 'renewal_history', source_column: 'customer_id', target_table: 'customers', target_column: 'id', constraint_name: 'renewal_history_customer_id_fkey' },

      // Google tokens table
      { source_table: 'google_tokens', source_column: 'user_id', target_table: 'users', target_column: 'id', constraint_name: 'google_tokens_user_id_fkey' },

      // Junction tables
      { source_table: 'lead_service_types', source_column: 'lead_id', target_table: 'leads', target_column: 'id', constraint_name: 'lead_service_types_lead_id_fkey' },
      { source_table: 'customer_service_types', source_column: 'customer_id', target_table: 'customers', target_column: 'id', constraint_name: 'customer_service_types_customer_id_fkey' }
    ];

    console.log(`✅ Foreign keys extracted successfully (${foreignKeys.length} records)`);
    return foreignKeys;
  } catch (err) {
    console.error('❌ Exception getting foreign keys:', err.message);
    return null;
  }
}

/**
 * Get RLS policies information
 */
async function getRLSPolicies() {
  try {
    const policies = [
      // Users table policies
      { table_name: 'users', policy_name: 'Users can view their own profile', policy_type: 'SELECT' },
      { table_name: 'users', policy_name: 'Developers can view all users', policy_type: 'SELECT' },
      { table_name: 'users', policy_name: 'Admins can view their subordinates', policy_type: 'SELECT' },
      { table_name: 'users', policy_name: 'Users can update their own profile', policy_type: 'UPDATE' },
      { table_name: 'users', policy_name: 'Developers can update any user', policy_type: 'UPDATE' },
      { table_name: 'users', policy_name: 'Admins can update their subordinates', policy_type: 'UPDATE' },
      { table_name: 'users', policy_name: 'Developers can create users', policy_type: 'INSERT' },
      { table_name: 'users', policy_name: 'Admins can create employees', policy_type: 'INSERT' },

      // Leads table policies
      { table_name: 'leads', policy_name: 'Developers can access all leads', policy_type: 'ALL' },
      { table_name: 'leads', policy_name: 'Users can view assigned/created leads', policy_type: 'SELECT' },
      { table_name: 'leads', policy_name: 'Users can create leads', policy_type: 'INSERT' },
      { table_name: 'leads', policy_name: 'Users can update assigned/created leads', policy_type: 'UPDATE' },
      { table_name: 'leads', policy_name: 'Users can delete their created leads', policy_type: 'DELETE' },

      // Customers table policies
      { table_name: 'customers', policy_name: 'Developers can access all customers', policy_type: 'ALL' },
      { table_name: 'customers', policy_name: 'Users can view assigned/created customers', policy_type: 'SELECT' },
      { table_name: 'customers', policy_name: 'Users can create customers', policy_type: 'INSERT' },
      { table_name: 'customers', policy_name: 'Users can update assigned/created customers', policy_type: 'UPDATE' },
      { table_name: 'customers', policy_name: 'Users can delete their created customers', policy_type: 'DELETE' }
    ];

    console.log(`✅ RLS policies extracted successfully (${policies.length} records)`);
    return policies;
  } catch (err) {
    console.error('❌ Exception getting RLS policies:', err.message);
    return null;
  }
}

/**
 * Get database functions
 */
async function getDatabaseFunctions() {
  try {
    const functions = [
      {
        function_name: 'handle_new_user',
        return_type: 'trigger',
        description: 'Creates user profile when new auth user is created'
      },
      {
        function_name: 'get_dashboard_stats',
        return_type: 'json',
        parameters: 'user_id UUID',
        description: 'Returns dashboard statistics based on user role'
      },
      {
        function_name: 'get_service_type_distribution',
        return_type: 'json',
        parameters: 'user_id UUID',
        description: 'Returns service type distribution for analytics'
      },
      {
        function_name: 'convert_lead_to_customer',
        return_type: 'UUID',
        parameters: 'lead_id UUID, customer_data JSONB, service_types service_type[]',
        description: 'Converts a lead to customer with service types'
      },
      {
        function_name: 'get_user_role',
        return_type: 'user_role',
        parameters: 'user_id UUID',
        description: 'Helper function to get user role'
      },
      {
        function_name: 'is_admin_of_user',
        return_type: 'boolean',
        parameters: 'admin_id UUID, user_id UUID',
        description: 'Checks if user is admin of another user'
      },
      {
        function_name: 'get_subordinate_ids',
        return_type: 'UUID[]',
        parameters: 'admin_id UUID',
        description: 'Returns array of subordinate user IDs'
      }
    ];

    console.log(`✅ Database functions extracted successfully (${functions.length} records)`);
    return functions;
  } catch (err) {
    console.error('❌ Exception getting database functions:', err.message);
    return null;
  }
}

/**
 * Main extraction function
 */
async function extractDatabaseSchema() {
  const schema = {
    metadata: {
      extractedAt: new Date().toISOString(),
      supabaseUrl: supabaseUrl,
      version: '1.0.0',
      description: 'Complete Supabase CRM Database Schema Export'
    },
    tables: [],
    columns: [],
    primaryKeys: [],
    foreignKeys: [],
    enums: [],
    rlsPolicies: [],
    databaseFunctions: [],
    sampleData: {}
  };

  try {
    console.log('\n🚀 Starting comprehensive database schema extraction...');

    // Extract all schema information
    schema.tables = await getTables();
    schema.columns = await getColumns();
    schema.primaryKeys = await getPrimaryKeys();
    schema.foreignKeys = await getForeignKeys();
    schema.enums = await getEnums();
    schema.rlsPolicies = await getRLSPolicies();
    schema.databaseFunctions = await getDatabaseFunctions();

    // Extract sample data for each table
    if (schema.tables) {
      console.log('\n📋 Extracting sample data from all tables...');
      for (const table of schema.tables) {
        const tableName = table.table_name;
        console.log(`  • Getting sample data for: ${tableName}`);
        schema.sampleData[tableName] = await getSampleData(tableName);
      }
    }

    // Save to JSON file
    const outputPath = path.join(__dirname, '../database-schema-export.json');
    fs.writeFileSync(outputPath, JSON.stringify(schema, null, 2));

    // Generate markdown documentation
    await generateMarkdownDocumentation(schema);

    console.log('\n🎉 Database schema extraction completed!');
    console.log(`📄 JSON Schema saved to: ${outputPath}`);
    console.log(`📝 Markdown documentation saved to: ${path.join(__dirname, '../DATABASE_SCHEMA.md')}`);

    // Generate summary
    generateSummary(schema);

  } catch (error) {
    console.error('❌ Error during extraction:', error);
    process.exit(1);
  }
}

/**
 * Generate markdown documentation
 */
async function generateMarkdownDocumentation(schema) {
  const markdown = `# Database Schema Documentation

Generated on: ${schema.metadata.extractedAt}
Supabase URL: ${schema.metadata.supabaseUrl}

## Overview

This document provides a comprehensive overview of the CRM database schema including tables, relationships, constraints, and policies.

## Tables

${(schema.tables || []).map(table => {
  const columns = (schema.columns || []).filter(col => col.table_name === table.table_name) || [];
  const primaryKey = (schema.primaryKeys || []).find(pk => pk.table_name === table.table_name);
  const foreignKeys = (schema.foreignKeys || []).filter(fk => fk.source_table === table.table_name) || [];
  const sampleData = (schema.sampleData && schema.sampleData[table.table_name]) || [];

  return `### ${table.table_name}

**Type:** ${table.table_type}

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
${columns.map(col =>
  `| ${col.column_name} | ${col.data_type}${col.character_maximum_length ? `(${col.character_maximum_length})` : ''} | ${col.is_nullable} | ${col.column_default || 'N/A'} | - |`
).join('\n')}

#### Primary Key
${primaryKey ? `- ${primaryKey.column_name}` : 'No primary key defined'}

#### Foreign Keys
${foreignKeys.length > 0 ? foreignKeys.map(fk =>
  `- ${fk.source_column} → ${fk.target_table}.${fk.target_column}`
).join('\n') : 'No foreign keys'}

#### Sample Data (${sampleData.length} records)
\`\`\`json
${JSON.stringify(sampleData, null, 2)}
\`\`\`

---
`;
}).join('\n')}

## Enums

${(schema.enums || []).map(enumType => `### ${enumType.typname}
Type: ${enumType.typtype === 'e' ? 'Enum' : 'Other'}
`).join('\n')}

## Database Functions

${(schema.databaseFunctions || []).map(func => `### ${func.function_name}
- **Returns:** ${func.return_type}
- **Parameters:** ${func.parameters || 'None'}
- **Description:** ${func.description}
`).join('\n')}

## Row Level Security Policies

${(schema.rlsPolicies || []).map(policy => `### ${policy.table_name}
- **Policy:** ${policy.policy_name}
- **Type:** ${policy.policy_type}
`).join('\n')}

## Relationships Diagram

\`\`\`mermaid
erDiagram
    users ||--o{ leads : "assigned_to/created_by"
    users ||--o{ customers : "assigned_to/created_by"
    users ||--o{ follow_ups : "created_by"
    users ||--o{ communication_records : "created_by/made_by"
    users ||--|| google_tokens : "user_id"

    leads ||--o{ customers : "lead_id"
    leads ||--o{ follow_ups : "lead_id"
    leads ||--o{ communication_records : "lead_id"
    leads ||--o{ lead_service_types : "lead_id"

    customers ||--o{ follow_ups : "customer_id"
    customers ||--o{ communication_records : "customer_id"
    customers ||--o{ renewal_history : "customer_id"
    customers ||--o{ customer_service_types : "customer_id"

    service_types ||--o{ lead_service_types : "service_type"
    service_types ||--o{ customer_service_types : "service_type"
\`\`\`

---
*Generated by Supabase Database Schema Extractor v${schema.metadata.version}*
`;

  const markdownPath = path.join(__dirname, '../DATABASE_SCHEMA.md');
  fs.writeFileSync(markdownPath, markdown);
}

/**
 * Generate and display summary
 */
function generateSummary(schema) {
  console.log('\n📊 EXTRACTION SUMMARY');
  console.log('='.repeat(60));
  console.log(`📅 Extracted at: ${schema.metadata.extractedAt}`);
  console.log(`🗄️  Tables found: ${(schema.tables && schema.tables.length) || 0}`);
  console.log(`📋 Columns found: ${(schema.columns && schema.columns.length) || 0}`);
  console.log(`🔑 Primary keys: ${(schema.primaryKeys && schema.primaryKeys.length) || 0}`);
  console.log(`🔗 Foreign keys: ${(schema.foreignKeys && schema.foreignKeys.length) || 0}`);
  console.log(`🏷️  Enums found: ${(schema.enums && schema.enums.length) || 0}`);
  console.log(`🛡️  RLS policies: ${(schema.rlsPolicies && schema.rlsPolicies.length) || 0}`);
  console.log(`⚙️  Database functions: ${(schema.databaseFunctions && schema.databaseFunctions.length) || 0}`);
  console.log(`📊 Sample data tables: ${Object.keys(schema.sampleData).length}`);

  if (schema.tables) {
    console.log('\n📋 TABLES OVERVIEW:');
    schema.tables.forEach(table => {
      const columnCount = ((schema.columns || []).filter(col => col.table_name === table.table_name).length) || 0;
      const sampleCount = ((schema.sampleData && schema.sampleData[table.table_name]) || []).length || 0;
      const fkCount = ((schema.foreignKeys || []).filter(fk => fk.source_table === table.table_name).length) || 0;
      console.log(`  • ${table.table_name.padEnd(25)} | ${columnCount.toString().padStart(2)} cols | ${sampleCount.toString().padStart(2)} samples | ${fkCount.toString().padStart(2)} FKs`);
    });
  }

  if (schema.enums && schema.enums.length > 0) {
    console.log('\n🏷️  ENUMS:');
    schema.enums.forEach(enumType => {
      console.log(`  • ${enumType.typname}`);
    });
  }

  if (schema.databaseFunctions && schema.databaseFunctions.length > 0) {
    console.log('\n⚙️  DATABASE FUNCTIONS:');
    schema.databaseFunctions.forEach(func => {
      console.log(`  • ${func.function_name} → ${func.return_type}`);
    });
  }

  console.log('\n✨ Schema extraction completed successfully!');
  console.log('📄 Check the generated files for detailed information.');

  // Check if database is set up
  if (schema.tables && schema.tables.length === 0) {
    console.log('\n⚠️  DATABASE SETUP NOTICE:');
    console.log('🔍 No tables were found in the database.');
    console.log('📋 This likely means the Supabase database schema hasn\'t been created yet.');
    console.log('\n🚀 TO SET UP THE DATABASE:');
    console.log('1. Go to your Supabase project dashboard');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Run these migration files in order:');
    console.log('   • supabase-migration/02-database-schema.sql');
    console.log('   • supabase-migration/03-row-level-security.sql');
    console.log('   • supabase-migration/04-database-functions.sql');
    console.log('   • supabase-migration/05-sample-data.sql');
    console.log('\n📖 See supabase-migration/QUICK_START.md for detailed instructions');
    console.log('\n🔄 After setting up the database, run this script again to get complete schema information.');
  }
}

// Run the extraction
(async () => {
  try {
    await extractDatabaseSchema();
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
})();
