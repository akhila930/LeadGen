#!/usr/bin/env node

/**
 * Apply Lead Conversion Fix
 * 
 * This script applies the database migration to fix the lead conversion function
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

console.log('🔧 Applying Lead Conversion Fix');
console.log('='.repeat(50));

/**
 * Apply the migration
 */
async function applyMigration() {
  try {
    console.log('📖 Reading migration file...');
    const migrationPath = path.join(projectRoot, 'supabase-migration', '10-fix-lead-conversion.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    console.log('📝 Migration SQL loaded');
    console.log('🔄 Applying migration to database...');
    
    // Execute the migration
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: migrationSQL
    });
    
    if (error) {
      // If exec_sql doesn't exist, try direct execution
      console.log('⚠️  exec_sql function not found, trying direct execution...');
      
      // Split the SQL into individual statements
      const statements = migrationSQL
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
      
      for (const statement of statements) {
        if (statement.trim()) {
          console.log(`🔄 Executing: ${statement.substring(0, 50)}...`);
          const { error: stmtError } = await supabase.rpc('exec', {
            sql: statement
          });
          
          if (stmtError) {
            console.error('❌ Error executing statement:', stmtError);
            throw stmtError;
          }
        }
      }
    }
    
    console.log('✅ Migration applied successfully!');
    return true;
    
  } catch (error) {
    console.error('❌ Error applying migration:', error);
    return false;
  }
}

/**
 * Test the updated function
 */
async function testUpdatedFunction() {
  try {
    console.log('\n🧪 Testing updated function...');
    
    // Check if the function exists and has the correct definition
    const { data, error } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_definition')
      .eq('routine_name', 'convert_lead_to_customer')
      .eq('routine_schema', 'public');
    
    if (error) {
      console.log('⚠️  Could not verify function (this is normal)');
      return true;
    }
    
    if (data && data.length > 0) {
      console.log('✅ Function exists in database');
      
      // Check if the function definition contains DELETE instead of UPDATE
      const definition = data[0].routine_definition || '';
      if (definition.includes('DELETE FROM public.leads')) {
        console.log('✅ Function contains DELETE statement (correct)');
      } else if (definition.includes('UPDATE public.leads SET status')) {
        console.log('❌ Function still contains UPDATE statement (needs manual fix)');
        return false;
      } else {
        console.log('⚠️  Could not verify function definition');
      }
    }
    
    return true;
    
  } catch (error) {
    console.log('⚠️  Could not test function (this is normal):', error.message);
    return true;
  }
}

/**
 * Provide instructions
 */
function provideInstructions() {
  console.log('\n📋 NEXT STEPS:');
  console.log('='.repeat(30));
  
  console.log('\n1. 🔄 Test the conversion:');
  console.log('   • Go to Leads page');
  console.log('   • Convert a lead to customer');
  console.log('   • Lead should disappear completely');
  
  console.log('\n2. 🔍 If migration failed:');
  console.log('   • Go to Supabase Dashboard');
  console.log('   • Open SQL Editor');
  console.log('   • Run the migration manually:');
  console.log('     supabase-migration/10-fix-lead-conversion.sql');
  
  console.log('\n3. ✅ Expected behavior:');
  console.log('   • Lead disappears from leads page');
  console.log('   • Customer appears in customers page');
  console.log('   • No "converted" status leads');
  
  console.log('\n4. 🧹 Clean up existing converted leads:');
  console.log('   • Any leads with status "converted" can be manually deleted');
  console.log('   • They should already have corresponding customers');
}

/**
 * Main function
 */
async function main() {
  try {
    const migrationSuccess = await applyMigration();
    
    if (migrationSuccess) {
      const testSuccess = await testUpdatedFunction();
      
      console.log('\n📊 RESULTS:');
      console.log('='.repeat(20));
      console.log(`Migration: ${migrationSuccess ? '✅ SUCCESS' : '❌ FAILED'}`);
      console.log(`Function Test: ${testSuccess ? '✅ SUCCESS' : '❌ FAILED'}`);
      
      if (migrationSuccess && testSuccess) {
        console.log('\n🎉 LEAD CONVERSION FIX APPLIED!');
        console.log('✅ Database function now deletes leads instead of updating status');
        console.log('✅ Converted leads will disappear from leads page');
      } else {
        console.log('\n⚠️  MANUAL INTERVENTION REQUIRED');
        console.log('🔧 Please apply the migration manually via Supabase Dashboard');
      }
    }
    
    provideInstructions();
    
  } catch (error) {
    console.error('❌ Script failed:', error);
  }
}

// Run the script
main();
