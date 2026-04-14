#!/usr/bin/env node

/**
 * Debug Position Issue
 * 
 * This script helps debug why position details are not showing for new employees
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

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

console.log('🔍 Debugging Position Display Issue');
console.log('='.repeat(50));

/**
 * Check if positions table exists and has data
 */
async function checkPositionsTable() {
  console.log('\n📋 Checking positions table...');
  
  try {
    const { data, error } = await supabase
      .from('positions')
      .select('*')
      .limit(5);
      
    if (error) {
      console.log('❌ Positions table error:', error.message);
      return false;
    }
    
    console.log(`✅ Positions table exists with ${data.length} records`);
    if (data.length > 0) {
      console.log('📊 Sample positions:');
      data.forEach((pos, index) => {
        console.log(`   ${index + 1}. ${pos.name} (ID: ${pos.id})`);
      });
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error checking positions table:', error);
    return false;
  }
}

/**
 * Check users table structure
 */
async function checkUsersTable() {
  console.log('\n👥 Checking users table...');
  
  try {
    // Check if position_id column exists
    const { data: users, error } = await supabase
      .from('users')
      .select('id, name, position, position_id')
      .limit(5);
      
    if (error) {
      console.log('❌ Users table error:', error.message);
      return false;
    }
    
    console.log(`✅ Users table accessible with ${users.length} records`);
    
    // Check which users have position_id vs position
    let hasPositionId = 0;
    let hasPosition = 0;
    
    users.forEach(user => {
      if (user.position_id) hasPositionId++;
      if (user.position) hasPosition++;
      
      console.log(`   ${user.name}:`);
      console.log(`     position: "${user.position || 'null'}"`);
      console.log(`     position_id: "${user.position_id || 'null'}"`);
    });
    
    console.log(`📊 Summary: ${hasPositionId} users with position_id, ${hasPosition} users with position string`);
    
    return true;
  } catch (error) {
    console.error('❌ Error checking users table:', error);
    return false;
  }
}

/**
 * Test the join query
 */
async function testJoinQuery() {
  console.log('\n🔗 Testing position join query...');
  
  try {
    const { data, error } = await supabase
      .from('users')
      .select(`
        id,
        name,
        position,
        position_id,
        position_details:position_id(
          id,
          name,
          description,
          department,
          level,
          is_active
        )
      `)
      .limit(5);
      
    if (error) {
      console.log('❌ Join query error:', error.message);
      return false;
    }
    
    console.log(`✅ Join query successful, ${data.length} records returned`);
    
    data.forEach(user => {
      console.log(`\n   User: ${user.name}`);
      console.log(`     position_id: ${user.position_id || 'null'}`);
      console.log(`     position_details: ${user.position_details ? JSON.stringify(user.position_details, null, 6) : 'null'}`);
      console.log(`     legacy position: "${user.position || 'null'}"`);
    });
    
    return true;
  } catch (error) {
    console.error('❌ Error testing join query:', error);
    return false;
  }
}

/**
 * Check foreign key relationship
 */
async function checkForeignKey() {
  console.log('\n🔑 Checking foreign key relationship...');
  
  try {
    // Try to get a user with position_id and manually fetch the position
    const { data: usersWithPositionId, error: userError } = await supabase
      .from('users')
      .select('id, name, position_id')
      .not('position_id', 'is', null)
      .limit(1);
      
    if (userError) {
      console.log('❌ Error fetching users with position_id:', userError.message);
      return false;
    }
    
    if (usersWithPositionId.length === 0) {
      console.log('⚠️  No users found with position_id');
      return false;
    }
    
    const user = usersWithPositionId[0];
    console.log(`✅ Found user with position_id: ${user.name} (position_id: ${user.position_id})`);
    
    // Try to fetch the position directly
    const { data: position, error: positionError } = await supabase
      .from('positions')
      .select('*')
      .eq('id', user.position_id)
      .single();
      
    if (positionError) {
      console.log('❌ Error fetching position by ID:', positionError.message);
      return false;
    }
    
    console.log('✅ Position found:', position.name);
    console.log('🔗 Foreign key relationship is working');
    
    return true;
  } catch (error) {
    console.error('❌ Error checking foreign key:', error);
    return false;
  }
}

/**
 * Provide recommendations
 */
function provideRecommendations() {
  console.log('\n💡 TROUBLESHOOTING RECOMMENDATIONS');
  console.log('='.repeat(50));
  
  console.log('\n🔧 If positions table doesn\'t exist:');
  console.log('   1. Run the migration: supabase-migration/07-positions-table.sql');
  console.log('   2. Verify table creation in Supabase dashboard');
  
  console.log('\n🔧 If position_id column is missing:');
  console.log('   1. The migration adds this column');
  console.log('   2. Check if migration was run completely');
  
  console.log('\n🔧 If join query fails:');
  console.log('   1. Check RLS policies on positions table');
  console.log('   2. Verify foreign key constraint exists');
  
  console.log('\n🔧 If no users have position_id:');
  console.log('   1. Create a new employee after running migration');
  console.log('   2. Check if position dropdown is working in UI');
  
  console.log('\n🔧 Next steps:');
  console.log('   1. Run database migration if not done');
  console.log('   2. Create a test position as admin');
  console.log('   3. Create a test employee with that position');
  console.log('   4. Check if position displays in user management');
}

/**
 * Main function
 */
async function main() {
  try {
    const positionsExist = await checkPositionsTable();
    const usersAccessible = await checkUsersTable();
    
    if (positionsExist && usersAccessible) {
      await testJoinQuery();
      await checkForeignKey();
    }
    
    provideRecommendations();
    
    console.log('\n🎯 SUMMARY:');
    console.log(`   Positions table: ${positionsExist ? 'EXISTS' : 'MISSING'}`);
    console.log(`   Users table: ${usersAccessible ? 'ACCESSIBLE' : 'ERROR'}`);
    
    if (!positionsExist) {
      console.log('\n⚠️  MAIN ISSUE: Positions table doesn\'t exist');
      console.log('   Run the database migration to fix this');
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

// Run the debug
main();
