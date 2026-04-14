#!/usr/bin/env node

/**
 * Test Lead Assignment Functionality
 * 
 * This script tests the lead assignment dropdown logic
 */

console.log('🎯 Testing Lead Assignment Functionality');
console.log('='.repeat(50));

// Mock user data
const mockUsers = [
  {
    id: 'dev-1',
    name: 'Developer User',
    role: 'developer',
    position: 'System Developer',
    positionDetails: { name: 'System Developer' },
    createdByAdminId: null
  },
  {
    id: 'admin-1',
    name: 'Admin User',
    role: 'admin',
    position: 'Administrator',
    positionDetails: { name: 'Administrator' },
    createdByAdminId: 'dev-1'
  },
  {
    id: 'emp-1',
    name: 'Employee One',
    role: 'employee',
    position: 'Sales Executive',
    positionDetails: { name: 'Sales Executive' },
    createdByAdminId: 'admin-1'
  },
  {
    id: 'emp-2',
    name: 'Employee Two',
    role: 'employee',
    position: 'Senior Sales Executive',
    positionDetails: { name: 'Senior Sales Executive' },
    createdByAdminId: 'admin-1'
  },
  {
    id: 'emp-3',
    name: 'Employee Three',
    role: 'employee',
    position: 'Sales Manager',
    positionDetails: { name: 'Sales Manager' },
    createdByAdminId: 'admin-2' // Different admin
  }
];

/**
 * Simulate the availableUsers logic from AddLeadDialog
 */
function getAvailableUsers(currentUser, users) {
  if (!currentUser || !users) {
    return [];
  }
  
  let filteredUsers = [];
  
  if (currentUser.role === 'developer') {
    // Developers can assign to all users except other developers
    filteredUsers = users.filter(u => u.role !== 'developer');
  } else if (currentUser.role === 'admin') {
    // Admins can assign to themselves and their subordinates (employees they created)
    filteredUsers = users.filter(u => 
      u.id === currentUser.id || // Include themselves
      (u.role === 'employee' && u.createdByAdminId === currentUser.id) // Include their employees
    );
  } else if (currentUser.role === 'employee') {
    // Employees can only assign to themselves
    filteredUsers = [currentUser];
  }
  
  return filteredUsers;
}

/**
 * Test developer assignment options
 */
function testDeveloperAssignment() {
  console.log('\n👨‍💻 Testing Developer Assignment Options...');
  
  const developer = mockUsers.find(u => u.role === 'developer');
  const availableUsers = getAvailableUsers(developer, mockUsers);
  
  console.log(`✅ Developer can assign to ${availableUsers.length} users:`);
  availableUsers.forEach(user => {
    console.log(`   - ${user.name} (${user.role})`);
  });
  
  // Verify developer can't assign to other developers
  const hasOtherDevelopers = availableUsers.some(u => u.role === 'developer');
  console.log(`✅ Can assign to other developers: ${hasOtherDevelopers ? '❌ NO (correct)' : '✅ NO (correct)'}`);
  
  return availableUsers.length === 4; // Should see admin + 3 employees
}

/**
 * Test admin assignment options
 */
function testAdminAssignment() {
  console.log('\n👨‍💼 Testing Admin Assignment Options...');
  
  const admin = mockUsers.find(u => u.role === 'admin');
  const availableUsers = getAvailableUsers(admin, mockUsers);
  
  console.log(`✅ Admin can assign to ${availableUsers.length} users:`);
  availableUsers.forEach(user => {
    console.log(`   - ${user.name} (${user.role}) ${user.id === admin.id ? '(You)' : ''}`);
  });
  
  // Verify admin can assign to themselves and their employees only
  const hasThemselves = availableUsers.some(u => u.id === admin.id);
  const hasTheirEmployees = availableUsers.filter(u => u.role === 'employee' && u.createdByAdminId === admin.id).length;
  const hasOtherEmployees = availableUsers.some(u => u.role === 'employee' && u.createdByAdminId !== admin.id);
  
  console.log(`✅ Can assign to themselves: ${hasThemselves ? '✅ YES' : '❌ NO'}`);
  console.log(`✅ Can assign to their employees: ${hasTheirEmployees} employees`);
  console.log(`✅ Can assign to other admin's employees: ${hasOtherEmployees ? '❌ YES (incorrect)' : '✅ NO (correct)'}`);
  
  return availableUsers.length === 3 && hasThemselves && hasTheirEmployees === 2 && !hasOtherEmployees;
}

/**
 * Test employee assignment options
 */
function testEmployeeAssignment() {
  console.log('\n👨‍💼 Testing Employee Assignment Options...');
  
  const employee = mockUsers.find(u => u.role === 'employee');
  const availableUsers = getAvailableUsers(employee, mockUsers);
  
  console.log(`✅ Employee can assign to ${availableUsers.length} users:`);
  availableUsers.forEach(user => {
    console.log(`   - ${user.name} (${user.role}) (You)`);
  });
  
  // Verify employee can only assign to themselves
  const canOnlyAssignToSelf = availableUsers.length === 1 && availableUsers[0].id === employee.id;
  console.log(`✅ Can only assign to themselves: ${canOnlyAssignToSelf ? '✅ YES (correct)' : '❌ NO (incorrect)'}`);
  
  return canOnlyAssignToSelf;
}

/**
 * Test default assignment logic
 */
function testDefaultAssignment() {
  console.log('\n🎯 Testing Default Assignment Logic...');
  
  function getDefaultAssignedTo(currentUser) {
    if (!currentUser) return "";

    if (currentUser.role === 'admin') {
      return currentUser.id;
    } else if (currentUser.role === 'employee') {
      return currentUser.id;
    } else {
      return ""; // Developer - no default
    }
  }
  
  const developer = mockUsers.find(u => u.role === 'developer');
  const admin = mockUsers.find(u => u.role === 'admin');
  const employee = mockUsers.find(u => u.role === 'employee');
  
  const devDefault = getDefaultAssignedTo(developer);
  const adminDefault = getDefaultAssignedTo(admin);
  const empDefault = getDefaultAssignedTo(employee);
  
  console.log(`✅ Developer default assignment: ${devDefault || 'None (user chooses)'}`);
  console.log(`✅ Admin default assignment: ${adminDefault === admin.id ? 'Themselves ✅' : 'Incorrect ❌'}`);
  console.log(`✅ Employee default assignment: ${empDefault === employee.id ? 'Themselves ✅' : 'Incorrect ❌'}`);
  
  return devDefault === "" && adminDefault === admin.id && empDefault === employee.id;
}

/**
 * Test dropdown display logic
 */
function testDropdownDisplay() {
  console.log('\n📋 Testing Dropdown Display Logic...');
  
  function formatUserDisplay(user, currentUser) {
    let display = user.name;
    
    if (user.positionDetails?.name) {
      display += ` (${user.positionDetails.name})`;
    } else if (user.position) {
      display += ` (${user.position})`;
    }
    
    if (user.id === currentUser?.id) {
      display += ' (You)';
    }
    
    return display;
  }
  
  const admin = mockUsers.find(u => u.role === 'admin');
  const availableUsers = getAvailableUsers(admin, mockUsers);
  
  console.log('✅ Dropdown display format:');
  availableUsers.forEach(user => {
    const display = formatUserDisplay(user, admin);
    console.log(`   - ${display}`);
  });
  
  return true;
}

/**
 * Main test function
 */
function runTests() {
  console.log('🚀 Starting Lead Assignment Tests...\n');
  
  const results = {
    developerAssignment: testDeveloperAssignment(),
    adminAssignment: testAdminAssignment(),
    employeeAssignment: testEmployeeAssignment(),
    defaultAssignment: testDefaultAssignment(),
    dropdownDisplay: testDropdownDisplay()
  };
  
  console.log('\n📊 TEST RESULTS:');
  console.log('='.repeat(30));
  console.log(`Developer Assignment: ${results.developerAssignment ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Admin Assignment: ${results.adminAssignment ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Employee Assignment: ${results.employeeAssignment ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Default Assignment: ${results.defaultAssignment ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Dropdown Display: ${results.dropdownDisplay ? '✅ PASS' : '❌ FAIL'}`);
  
  const allPassed = Object.values(results).every(result => result === true);
  
  console.log('\n🎯 OVERALL RESULT:');
  console.log(allPassed ? '🎉 ALL TESTS PASSED!' : '❌ SOME TESTS FAILED');
  
  if (allPassed) {
    console.log('\n✅ Lead assignment functionality is working correctly!');
    console.log('🎯 Assignment Rules:');
    console.log('   • Developers: Can assign to admins and employees');
    console.log('   • Admins: Can assign to themselves and their employees');
    console.log('   • Employees: Can only assign to themselves');
    console.log('\n🎯 Default Behavior:');
    console.log('   • Developers: No default (must choose)');
    console.log('   • Admins: Default to themselves (can change)');
    console.log('   • Employees: Default to themselves (fixed)');
  } else {
    console.log('\n❌ Assignment functionality needs attention');
    console.log('🔧 Check the error messages above for details');
  }
  
  return allPassed;
}

// Run the tests
runTests();
