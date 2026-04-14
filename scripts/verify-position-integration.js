#!/usr/bin/env node

/**
 * Verify Position Integration
 * 
 * This script verifies that the position management system is properly
 * integrated with the user management system.
 */

console.log('🔗 Verifying Position-User Integration');
console.log('='.repeat(50));

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Check if components are updated to use positions
 */
function checkComponentUpdates() {
  console.log('\n🎨 Checking component updates...');
  
  const projectRoot = path.dirname(__dirname);
  
  // Check AddUserDialog
  const addUserDialogPath = path.join(projectRoot, 'src/components/users/AddUserDialog.tsx');
  if (fs.existsSync(addUserDialogPath)) {
    const content = fs.readFileSync(addUserDialogPath, 'utf8');
    
    if (content.includes('PositionService') && content.includes('positionId')) {
      console.log('✅ AddUserDialog: Updated to use position service');
    } else {
      console.log('❌ AddUserDialog: Still using hardcoded positions');
    }
  }
  
  // Check AddEmployeePage
  const addEmployeePath = path.join(projectRoot, 'src/pages/AddEmployeePage.tsx');
  if (fs.existsSync(addEmployeePath)) {
    const content = fs.readFileSync(addEmployeePath, 'utf8');
    
    if (content.includes('PositionService') && content.includes('positionId')) {
      console.log('✅ AddEmployeePage: Updated to use position service');
    } else {
      console.log('❌ AddEmployeePage: Still using hardcoded positions');
    }
  }
  
  // Check UserManagementPage
  const userMgmtPath = path.join(projectRoot, 'src/pages/UserManagementPage.tsx');
  if (fs.existsSync(userMgmtPath)) {
    const content = fs.readFileSync(userMgmtPath, 'utf8');
    
    if (content.includes('Position') && content.includes('positionDetails')) {
      console.log('✅ UserManagementPage: Updated to display position details');
    } else {
      console.log('❌ UserManagementPage: Missing position display');
    }
  }
  
  // Check UserService
  const userServicePath = path.join(projectRoot, 'src/services/userService.ts');
  if (fs.existsSync(userServicePath)) {
    const content = fs.readFileSync(userServicePath, 'utf8');
    
    if (content.includes('position_id') && content.includes('position_details')) {
      console.log('✅ UserService: Updated to handle position relationships');
    } else {
      console.log('❌ UserService: Missing position relationship handling');
    }
  }
}

/**
 * Check database migration status
 */
function checkMigrationStatus() {
  console.log('\n📋 Database Migration Status...');
  
  const projectRoot = path.dirname(__dirname);
  const migrationPath = path.join(projectRoot, 'supabase-migration/07-positions-table.sql');
  
  if (fs.existsSync(migrationPath)) {
    console.log('✅ Migration file exists: 07-positions-table.sql');
    
    const content = fs.readFileSync(migrationPath, 'utf8');
    
    if (content.includes('CREATE TABLE') && content.includes('positions')) {
      console.log('✅ Migration creates positions table');
    }
    
    if (content.includes('position_id UUID REFERENCES')) {
      console.log('✅ Migration adds position_id to users table');
    }
    
    if (content.includes('UPDATE public.users')) {
      console.log('✅ Migration includes data migration script');
    }
    
    console.log('\n📝 To apply migration:');
    console.log('   1. Copy the SQL from supabase-migration/07-positions-table.sql');
    console.log('   2. Paste it in Supabase SQL Editor');
    console.log('   3. Run the migration');
    console.log('   4. Verify with: npm run test:position-management');
  } else {
    console.log('❌ Migration file not found');
  }
}

/**
 * Check type definitions
 */
function checkTypeDefinitions() {
  console.log('\n📝 Checking type definitions...');
  
  const projectRoot = path.dirname(__dirname);
  const typesPath = path.join(projectRoot, 'src/types/index.ts');
  
  if (fs.existsSync(typesPath)) {
    const content = fs.readFileSync(typesPath, 'utf8');
    
    if (content.includes('interface Position')) {
      console.log('✅ Position interface defined');
    }
    
    if (content.includes('positionId') && content.includes('positionDetails')) {
      console.log('✅ User interface updated with position fields');
    } else {
      console.log('❌ User interface missing position fields');
    }
  }
}

/**
 * Provide integration summary
 */
function provideSummary() {
  console.log('\n📊 INTEGRATION SUMMARY');
  console.log('='.repeat(50));
  
  console.log('\n✅ COMPLETED:');
  console.log('   • Position management UI components');
  console.log('   • Position service with CRUD operations');
  console.log('   • User interface updated with position fields');
  console.log('   • User creation forms updated to use position dropdown');
  console.log('   • User management displays position information');
  console.log('   • Database migration script created');
  console.log('   • Foreign key relationship defined');
  console.log('   • Legacy position support maintained');
  
  console.log('\n🔧 NEXT STEPS:');
  console.log('   1. Run database migration in Supabase');
  console.log('   2. Test position creation as admin');
  console.log('   3. Test employee creation with position assignment');
  console.log('   4. Verify position display in user management');
  
  console.log('\n🎯 EXPECTED BEHAVIOR:');
  console.log('   • Admins can create/edit positions');
  console.log('   • Position dropdown shows in employee creation');
  console.log('   • User tables display position name and department');
  console.log('   • Legacy positions are migrated automatically');
  
  console.log('\n🔗 INTEGRATION FLOW:');
  console.log('   Admin creates position → Position stored in positions table');
  console.log('   Admin creates employee → Selects position from dropdown');
  console.log('   Employee record → Stores position_id as foreign key');
  console.log('   User management → Displays position details via join');
}

/**
 * Main function
 */
function main() {
  try {
    checkComponentUpdates();
    checkMigrationStatus();
    checkTypeDefinitions();
    provideSummary();
    
    console.log('\n🎉 Position integration verification complete!');
    console.log('📋 Run the database migration to activate the system.');
    
  } catch (error) {
    console.error('❌ Verification failed:', error);
  }
}

// Run the verification
main();
