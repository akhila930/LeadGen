#!/usr/bin/env node

/**
 * Test User Creation with Position
 * 
 * This script tests creating a user with a position to verify the integration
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

console.log('🧪 Testing User Creation with Position');
console.log('='.repeat(50));

/**
 * Get a position ID to use for testing
 */
async function getTestPositionId() {
  try {
    const { data, error } = await supabase
      .from('positions')
      .select('id, name')
      .eq('is_active', true)
      .limit(1)
      .single();
      
    if (error) {
      console.log('❌ Error getting position:', error.message);
      return null;
    }
    
    console.log(`✅ Using position: ${data.name} (ID: ${data.id})`);
    return data.id;
  } catch (error) {
    console.error('❌ Error getting test position:', error);
    return null;
  }
}

/**
 * Create a test user with position
 */
async function createTestUser(positionId) {
  try {
    const testEmail = `test-user-${Date.now()}@example.com`;
    const testPassword = 'TestPassword123!';
    
    console.log(`\n👤 Creating test user: ${testEmail}`);
    
    // Create auth user first
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true
    });
    
    if (authError) {
      console.log('❌ Auth creation error:', authError.message);
      return null;
    }
    
    console.log('✅ Auth user created');
    
    // Create profile with position_id
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        name: 'Test User with Position',
        email: testEmail,
        role: 'employee',
        position_id: positionId,
        permissions: {}
      })
      .select()
      .single();
      
    if (profileError) {
      console.log('❌ Profile creation error:', profileError.message);
      return null;
    }
    
    console.log('✅ Profile created with position_id:', profileData.position_id);
    return profileData;
  } catch (error) {
    console.error('❌ Error creating test user:', error);
    return null;
  }
}

/**
 * Test the join query with the new user
 */
async function testJoinWithNewUser(userId) {
  try {
    console.log('\n🔗 Testing join query with new user...');
    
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
      .eq('id', userId)
      .single();
      
    if (error) {
      console.log('❌ Join query error:', error.message);
      return false;
    }
    
    console.log('✅ Join query successful');
    console.log('📊 User data:');
    console.log(`   Name: ${data.name}`);
    console.log(`   position_id: ${data.position_id}`);
    console.log(`   position_details: ${data.position_details ? JSON.stringify(data.position_details, null, 4) : 'null'}`);
    
    return data.position_details !== null;
  } catch (error) {
    console.error('❌ Error testing join query:', error);
    return false;
  }
}

/**
 * Clean up test user
 */
async function cleanupTestUser(userId) {
  try {
    console.log('\n🧹 Cleaning up test user...');
    
    // Delete profile
    await supabase
      .from('users')
      .delete()
      .eq('id', userId);
      
    // Delete auth user
    await supabase.auth.admin.deleteUser(userId);
    
    console.log('✅ Test user cleaned up');
  } catch (error) {
    console.error('⚠️  Error cleaning up test user:', error);
  }
}

/**
 * Main function
 */
async function main() {
  try {
    const positionId = await getTestPositionId();
    
    if (!positionId) {
      console.log('❌ Cannot proceed without a position ID');
      console.log('💡 Make sure positions table has data');
      return;
    }
    
    const testUser = await createTestUser(positionId);
    
    if (!testUser) {
      console.log('❌ Failed to create test user');
      return;
    }
    
    const joinWorking = await testJoinWithNewUser(testUser.id);
    
    console.log('\n📊 TEST RESULTS:');
    console.log(`   User creation: ${testUser ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   Position assignment: ${testUser?.position_id ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   Join query: ${joinWorking ? 'SUCCESS' : 'FAILED'}`);
    
    if (testUser && testUser.position_id && joinWorking) {
      console.log('\n🎉 POSITION INTEGRATION IS WORKING!');
      console.log('✅ Users can be created with position_id');
      console.log('✅ Position details are retrieved via join');
      console.log('💡 The issue might be in the UI forms not sending position_id');
    } else {
      console.log('\n❌ POSITION INTEGRATION HAS ISSUES');
      console.log('🔧 Check database schema and foreign key constraints');
    }
    
    // Clean up
    if (testUser) {
      await cleanupTestUser(testUser.id);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
main();
