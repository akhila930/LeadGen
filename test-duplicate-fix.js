// Test script to verify duplicate checking works in the browser
// Run this in the browser console after the migration

console.log('🧪 Testing Duplicate Check Fix...');

// Function to test the duplicate checking
async function testDuplicateChecking() {
  try {
    console.log('📋 Testing Lead Creation...');
    
    // Test 1: Create a lead
    const testLead = {
      name: 'Test Lead Duplicate',
      email: 'testduplicate@example.com',
      mobile: '9876543210',
      city: 'Test City',
      serviceTypes: ['training'],
      company: 'Test Company',
      aum: 100000
    };
    
    console.log('Creating first lead...');
    try {
      const result1 = await window.crmContext?.addLead(testLead);
      console.log('✅ First lead created successfully');
    } catch (error) {
      console.log('❌ Error creating first lead:', error.message);
      return;
    }
    
    // Test 2: Try to create duplicate lead (should fail with error message)
    console.log('Attempting to create duplicate lead...');
    try {
      const result2 = await window.crmContext?.addLead(testLead);
      console.log('❌ Duplicate lead was created (this should not happen!)');
    } catch (error) {
      console.log('✅ Duplicate lead blocked with message:', error.message);
      
      // Check if error message contains expected information
      if (error.message.includes('already exists') && 
          error.message.includes('Test Lead Duplicate')) {
        console.log('✅ Error message contains correct details');
      } else {
        console.log('⚠️ Error message format might need improvement:', error.message);
      }
    }
    
    // Test 3: Try with different email but same mobile
    console.log('Testing mobile number duplicate...');
    const testLeadMobile = {
      ...testLead,
      email: 'different@example.com',
      name: 'Different Name'
    };
    
    try {
      const result3 = await window.crmContext?.addLead(testLeadMobile);
      console.log('❌ Duplicate mobile lead was created (this should not happen!)');
    } catch (error) {
      console.log('✅ Duplicate mobile blocked with message:', error.message);
    }
    
    console.log('🎉 Lead duplicate testing completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Function to test customer duplicates
async function testCustomerDuplicates() {
  try {
    console.log('👥 Testing Customer Creation...');
    
    const testCustomer = {
      name: 'Test Customer Duplicate',
      email: 'testcustomer@example.com',
      mobile: '1122334455',
      city: 'Test City',
      serviceTypes: ['wealth'],
      status: 'active'
    };
    
    console.log('Creating first customer...');
    try {
      const result1 = await window.crmContext?.addCustomer(testCustomer);
      console.log('✅ First customer created successfully');
    } catch (error) {
      console.log('❌ Error creating first customer:', error.message);
      return;
    }
    
    // Try to create duplicate
    console.log('Attempting to create duplicate customer...');
    try {
      const result2 = await window.crmContext?.addCustomer(testCustomer);
      console.log('❌ Duplicate customer was created (this should not happen!)');
    } catch (error) {
      console.log('✅ Duplicate customer blocked with message:', error.message);
    }
    
    console.log('🎉 Customer duplicate testing completed!');
    
  } catch (error) {
    console.error('❌ Customer test failed:', error);
  }
}

// Function to check if functions exist in database
async function checkDatabaseFunctions() {
  console.log('🔍 Checking database functions...');
  
  try {
    // This would need to be run in a context where you have direct database access
    console.log('ℹ️ To check database functions, run this SQL query:');
    console.log(`
      SELECT routine_name, routine_type 
      FROM information_schema.routines 
      WHERE routine_name IN ('check_duplicate_leads_v2', 'check_duplicate_customers_v2')
      AND routine_schema = 'public';
    `);
  } catch (error) {
    console.error('Error checking functions:', error);
  }
}

// Main test function
async function runAllTests() {
  console.log('🚀 Starting Duplicate Check Tests...');
  console.log('Make sure you have run the migration first!');
  
  // Check if CRM context is available
  if (!window.crmContext) {
    console.error('❌ CRM context not available. Make sure you are logged in and on the CRM page.');
    return;
  }
  
  await checkDatabaseFunctions();
  await testDuplicateChecking();
  await testCustomerDuplicates();
  
  console.log('✅ All tests completed!');
  console.log('📝 Summary:');
  console.log('- If you see "Duplicate blocked" messages, the fix is working!');
  console.log('- If you see "Duplicate was created" messages, there might be an issue.');
  console.log('- Check the error messages to ensure they are user-friendly.');
}

// Make functions available globally
window.testDuplicateChecking = testDuplicateChecking;
window.testCustomerDuplicates = testCustomerDuplicates;
window.runAllTests = runAllTests;

console.log('🔧 Test functions loaded. Run:');
console.log('  runAllTests() - Run all duplicate tests');
console.log('  testDuplicateChecking() - Test lead duplicates only');
console.log('  testCustomerDuplicates() - Test customer duplicates only');

// Auto-run if requested
if (window.location.search.includes('autotest=true')) {
  runAllTests();
}
