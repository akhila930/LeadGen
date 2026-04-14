#!/usr/bin/env node

/**
 * Test Position Management System
 * 
 * This script tests the position management functionality including
 * database setup, CRUD operations, and UI components.
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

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

console.log('🏢 Testing Position Management System');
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
      console.log('❌ Positions table not found or accessible');
      console.log('   Error:', error.message);
      console.log('   📝 Run the migration: supabase-migration/07-positions-table.sql');
      return false;
    }
    
    console.log(`✅ Positions table exists with ${data.length} sample records`);
    
    if (data.length > 0) {
      console.log('📊 Sample positions:');
      data.forEach((pos, index) => {
        console.log(`   ${index + 1}. ${pos.name} (${pos.department || 'No dept'}) - ${pos.level || 'No level'}`);
      });
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error checking positions table:', error);
    return false;
  }
}

/**
 * Test position CRUD operations
 */
async function testPositionCRUD() {
  console.log('\n🧪 Testing Position CRUD operations...');
  
  try {
    // Test CREATE
    console.log('📝 Testing CREATE operation...');
    const testPosition = {
      name: 'Test Position Manager',
      description: 'Test position for automated testing',
      department: 'Testing',
      level: 'manager',
      is_active: true
    };
    
    const { data: created, error: createError } = await supabase
      .from('positions')
      .insert(testPosition)
      .select()
      .single();
      
    if (createError) {
      console.log('❌ CREATE failed:', createError.message);
      return false;
    }
    
    console.log('✅ CREATE successful:', created.name);
    const testId = created.id;
    
    // Test READ
    console.log('📖 Testing READ operation...');
    const { data: read, error: readError } = await supabase
      .from('positions')
      .select('*')
      .eq('id', testId)
      .single();
      
    if (readError || !read) {
      console.log('❌ READ failed');
      return false;
    }
    
    console.log('✅ READ successful:', read.name);
    
    // Test UPDATE
    console.log('✏️  Testing UPDATE operation...');
    const { data: updated, error: updateError } = await supabase
      .from('positions')
      .update({ 
        description: 'Updated test position description',
        level: 'senior'
      })
      .eq('id', testId)
      .select()
      .single();
      
    if (updateError) {
      console.log('❌ UPDATE failed:', updateError.message);
      return false;
    }
    
    console.log('✅ UPDATE successful:', updated.description);
    
    // Test DELETE (soft delete)
    console.log('🗑️  Testing DELETE operation...');
    const { error: deleteError } = await supabase
      .from('positions')
      .update({ is_active: false })
      .eq('id', testId);
      
    if (deleteError) {
      console.log('❌ DELETE failed:', deleteError.message);
      return false;
    }
    
    console.log('✅ DELETE (soft) successful');
    
    // Cleanup - hard delete the test record
    await supabase
      .from('positions')
      .delete()
      .eq('id', testId);
    
    return true;
  } catch (error) {
    console.error('❌ CRUD test failed:', error);
    return false;
  }
}

/**
 * Check UI components exist
 */
function checkUIComponents() {
  console.log('\n🎨 Checking UI components...');
  
  const components = [
    'src/pages/PositionsPage.tsx',
    'src/components/positions/AddPositionDialog.tsx',
    'src/components/positions/EditPositionDialog.tsx',
    'src/components/positions/PositionsList.tsx',
    'src/services/positionService.ts'
  ];
  
  let allExist = true;
  
  for (const component of components) {
    const filePath = path.join(projectRoot, component);
    
    if (fs.existsSync(filePath)) {
      console.log(`✅ ${path.basename(component)}: Available`);
    } else {
      console.log(`❌ ${path.basename(component)}: Missing`);
      allExist = false;
    }
  }
  
  return allExist;
}

/**
 * Check navigation integration
 */
function checkNavigation() {
  console.log('\n🧭 Checking navigation integration...');
  
  try {
    // Check if positions route is added to App.tsx
    const appPath = path.join(projectRoot, 'src/App.tsx');
    const appContent = fs.readFileSync(appPath, 'utf8');
    
    if (appContent.includes('/positions') && appContent.includes('PositionsPage')) {
      console.log('✅ Positions route added to App.tsx');
    } else {
      console.log('❌ Positions route missing from App.tsx');
      return false;
    }
    
    // Check if positions menu item is added to sidebar
    const sidebarPath = path.join(projectRoot, 'src/components/layout/SidebarNav.tsx');
    const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
    
    if (sidebarContent.includes('Positions') && sidebarContent.includes('/positions')) {
      console.log('✅ Positions menu item added to sidebar');
    } else {
      console.log('❌ Positions menu item missing from sidebar');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error checking navigation:', error);
    return false;
  }
}

/**
 * Check permissions and access control
 */
async function checkPermissions() {
  console.log('\n🔒 Checking permissions and access control...');

  try {
    // Check if admin users exist
    const { data: admins, error: adminError } = await supabase
      .from('users')
      .select('id, name, role')
      .eq('role', 'admin')
      .limit(1);

    if (adminError) {
      console.log('⚠️  Could not check admin users:', adminError.message);
      return false;
    }

    if (admins && admins.length > 0) {
      console.log(`✅ Found ${admins.length} admin user(s) who can manage positions`);
      console.log(`   Admin: ${admins[0].name}`);
    } else {
      console.log('⚠️  No admin users found - create an admin to test position management');
    }

    // Check RLS policies (basic check)
    const { data: policies, error: policyError } = await supabase
      .rpc('sql', {
        query: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
          FROM pg_policies
          WHERE tablename = 'positions';
        `
      });

    if (!policyError && policies && policies.length > 0) {
      console.log(`✅ Found ${policies.length} RLS policies for positions table`);
    } else {
      console.log('⚠️  Could not verify RLS policies');
    }

    return true;
  } catch (error) {
    console.error('❌ Error checking permissions:', error);
    return false;
  }
}

/**
 * Check position-user integration
 */
async function checkPositionUserIntegration() {
  console.log('\n🔗 Checking position-user integration...');

  try {
    // Check if users table has position_id column
    const { data: columns, error: columnError } = await supabase
      .rpc('sql', {
        query: `
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_name = 'users'
          AND column_name IN ('position', 'position_id');
        `
      });

    if (columnError) {
      console.log('⚠️  Could not check users table columns:', columnError.message);
      return false;
    }

    const hasPositionId = columns?.some(col => col.column_name === 'position_id');
    const hasPosition = columns?.some(col => col.column_name === 'position');

    if (hasPositionId) {
      console.log('✅ Users table has position_id column (UUID reference)');
    } else {
      console.log('❌ Users table missing position_id column');
    }

    if (hasPosition) {
      console.log('✅ Users table has position column (legacy)');
    }

    // Test foreign key relationship
    const { data: fkData, error: fkError } = await supabase
      .rpc('sql', {
        query: `
          SELECT
            tc.constraint_name,
            tc.table_name,
            kcu.column_name,
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name
          FROM information_schema.table_constraints AS tc
          JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
            AND tc.table_schema = kcu.table_schema
          JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
            AND ccu.table_schema = tc.table_schema
          WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name = 'users'
          AND kcu.column_name = 'position_id';
        `
      });

    if (!fkError && fkData && fkData.length > 0) {
      console.log('✅ Foreign key relationship established: users.position_id → positions.id');
    } else {
      console.log('⚠️  Foreign key relationship not found or not accessible');
    }

    return hasPositionId;
  } catch (error) {
    console.error('❌ Error checking position-user integration:', error);
    return false;
  }
}

/**
 * Provide usage instructions
 */
function provideUsageInstructions() {
  console.log('\n📋 POSITION MANAGEMENT USAGE:');
  console.log('='.repeat(50));
  
  console.log('\n🚀 Getting Started:');
  console.log('   1. Run the database migration: supabase-migration/07-positions-table.sql');
  console.log('   2. Start the development server: npm run dev');
  console.log('   3. Login as an admin user');
  console.log('   4. Navigate to "Positions" in the sidebar');
  
  console.log('\n👨‍💼 Admin Features:');
  console.log('   • Create new positions with name, description, department, level');
  console.log('   • Edit existing positions');
  console.log('   • Activate/deactivate positions');
  console.log('   • Delete positions (soft delete)');
  console.log('   • Filter positions by department, level, status');
  console.log('   • Search positions by name, department, or description');
  
  console.log('\n🏢 Position Structure:');
  console.log('   • Name: Job title (e.g., "Sales Executive")');
  console.log('   • Description: Role responsibilities');
  console.log('   • Department: Organizational unit');
  console.log('   • Level: junior, senior, manager, executive');
  console.log('   • Status: Active/Inactive');
  
  console.log('\n🔗 Integration:');
  console.log('   • Positions can be assigned to employees during user creation');
  console.log('   • User table has position_id foreign key to positions table');
  console.log('   • Position details are displayed in user management');
  console.log('   • Used for organizational charts and reporting');
  console.log('   • Supports both new UUID references and legacy string positions');
  
  console.log('\n🎯 Access Control:');
  console.log('   • Only admins and developers can manage positions');
  console.log('   • All authenticated users can view active positions');
  console.log('   • RLS policies ensure data security');
}

/**
 * Main function
 */
async function main() {
  try {
    const tableExists = await checkPositionsTable();
    const crudWorks = tableExists ? await testPositionCRUD() : false;
    const uiExists = checkUIComponents();
    const navIntegrated = checkNavigation();
    const permissionsOk = await checkPermissions();
    const integrationOk = await checkPositionUserIntegration();
    
    console.log('\n📊 POSITION MANAGEMENT TEST SUMMARY:');
    console.log('='.repeat(50));
    console.log(`✅ Database Table: ${tableExists ? 'READY' : 'NEEDS SETUP'}`);
    console.log(`✅ CRUD Operations: ${crudWorks ? 'WORKING' : 'FAILED'}`);
    console.log(`✅ UI Components: ${uiExists ? 'AVAILABLE' : 'MISSING'}`);
    console.log(`✅ Navigation: ${navIntegrated ? 'INTEGRATED' : 'NEEDS SETUP'}`);
    console.log(`✅ Permissions: ${permissionsOk ? 'CONFIGURED' : 'NEEDS REVIEW'}`);
    console.log(`✅ User Integration: ${integrationOk ? 'CONNECTED' : 'NEEDS SETUP'}`);

    if (tableExists && crudWorks && uiExists && navIntegrated && integrationOk) {
      console.log('\n🎉 POSITION MANAGEMENT IS READY!');
      console.log('✅ Admins can now create and manage positions');
      console.log('✅ All components are properly integrated');
      console.log('✅ Database operations are working');
      
      provideUsageInstructions();
    } else {
      console.log('\n⚠️  POSITION MANAGEMENT NEEDS ATTENTION');
      console.log('🔧 Some components need to be set up or fixed');
      
      if (!tableExists) {
        console.log('\n📝 Next Steps:');
        console.log('   1. Run the database migration in Supabase');
        console.log('   2. Re-run this test to verify setup');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
main();
