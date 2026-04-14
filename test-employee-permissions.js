// Test script to verify employee permissions
// This should be run in the browser console after logging in as an employee

console.log('=== EMPLOYEE PERMISSIONS TEST ===');

// Function to test employee permissions
function testEmployeePermissions() {
  // Get current user from the CRM context
  const currentUser = window.crmContext?.currentUser;
  
  if (!currentUser) {
    console.error('❌ No current user found. Make sure you are logged in.');
    return;
  }
  
  console.log('👤 Current User:', currentUser.name, `(${currentUser.role})`);
  console.log('📧 Email:', currentUser.email);
  
  if (currentUser.role !== 'employee') {
    console.warn('⚠️  This test is designed for employee users. Current role:', currentUser.role);
  }
  
  console.log('\n=== PERMISSION ANALYSIS ===');
  
  const permissions = currentUser.permissions;
  if (!permissions) {
    console.error('❌ No permissions found for user');
    return;
  }
  
  // Test lead permissions
  console.log('\n📋 LEAD PERMISSIONS:');
  console.log('  viewLeads:', permissions.viewLeads || '❌ NOT SET');
  console.log('  createLeads:', permissions.createLeads ? '✅ YES' : '❌ NO');
  console.log('  editLeads:', permissions.editLeads || '❌ NOT SET');
  console.log('  deleteLeads:', permissions.deleteLeads || '❌ NOT SET');
  console.log('  assignLeads:', permissions.assignLeads ? '✅ YES' : '❌ NO');
  
  // Test customer permissions
  console.log('\n👥 CUSTOMER PERMISSIONS:');
  console.log('  viewCustomers:', permissions.viewCustomers || '❌ NOT SET');
  console.log('  createCustomers:', permissions.createCustomers ? '✅ YES' : '❌ NO');
  console.log('  editCustomers:', permissions.editCustomers || '❌ NOT SET');
  console.log('  deleteCustomers:', permissions.deleteCustomers || '❌ NOT SET');
  console.log('  manageRenewals:', permissions.manageRenewals ? '✅ YES' : '❌ NO');
  
  // Test communication permissions
  console.log('\n💬 COMMUNICATION PERMISSIONS:');
  console.log('  viewCommunications:', permissions.viewCommunications || '❌ NOT SET');
  console.log('  addCommunications:', permissions.addCommunications ? '✅ YES' : '❌ NO');
  console.log('  playRecordings:', permissions.playRecordings ? '✅ YES' : '❌ NO');
  console.log('  downloadRecordings:', permissions.downloadRecordings ? '✅ YES' : '❌ NO');
  
  // Test user management permissions
  console.log('\n👤 USER MANAGEMENT PERMISSIONS:');
  console.log('  viewUsers:', permissions.viewUsers || '❌ NOT SET');
  console.log('  createAdmin:', permissions.createAdmin ? '✅ YES' : '❌ NO');
  console.log('  createEmployee:', permissions.createEmployee ? '✅ YES' : '❌ NO');
  console.log('  editUserPermissions:', permissions.editUserPermissions ? '✅ YES' : '❌ NO');
  console.log('  deleteUser:', permissions.deleteUser ? '✅ YES' : '❌ NO');
  
  // Expected vs Actual
  console.log('\n=== EXPECTED vs ACTUAL ===');
  
  const expectedPermissions = {
    viewLeads: 'own',
    createLeads: true,
    editLeads: 'own',
    deleteLeads: 'own',
    viewCustomers: 'own',
    createCustomers: true,
    editCustomers: 'own',
    deleteCustomers: 'own',
    manageRenewals: true,
    viewCommunications: 'own',
    addCommunications: true,
    playRecordings: true,
    downloadRecordings: false,
    viewUsers: 'none',
    createAdmin: false,
    createEmployee: false,
    editUserPermissions: false,
    deleteUser: false,
    clearSystemData: false
  };
  
  let allCorrect = true;
  
  for (const [key, expectedValue] of Object.entries(expectedPermissions)) {
    const actualValue = permissions[key];
    const isCorrect = actualValue === expectedValue;
    
    if (!isCorrect) {
      console.log(`❌ ${key}: Expected "${expectedValue}", Got "${actualValue}"`);
      allCorrect = false;
    } else {
      console.log(`✅ ${key}: "${actualValue}" (correct)`);
    }
  }
  
  console.log('\n=== SUMMARY ===');
  if (allCorrect) {
    console.log('🎉 All permissions are correctly set!');
  } else {
    console.log('⚠️  Some permissions are incorrect. Check the issues above.');
  }
  
  return {
    user: currentUser,
    permissions: permissions,
    expected: expectedPermissions,
    allCorrect: allCorrect
  };
}

// Function to test actual functionality
function testEmployeeFunctionality() {
  console.log('\n=== FUNCTIONALITY TEST ===');
  console.log('To test actual functionality:');
  console.log('1. Try to create a new lead');
  console.log('2. Try to edit a lead you created');
  console.log('3. Try to edit a lead assigned to you');
  console.log('4. Try to delete a lead you created');
  console.log('5. Try to convert a lead to customer');
  console.log('6. Try to create a new customer');
  console.log('7. Try to edit a customer you created');
  console.log('8. Try to manage customer renewals');
}

// Make functions available globally
window.testEmployeePermissions = testEmployeePermissions;
window.testEmployeeFunctionality = testEmployeeFunctionality;

console.log('🔧 Test functions loaded. Run:');
console.log('  testEmployeePermissions() - Check permission settings');
console.log('  testEmployeeFunctionality() - Get functionality test guide');

// Auto-run the permission test
testEmployeePermissions();
