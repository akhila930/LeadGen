// Debug script to test employee permissions
// Run this in the browser console after creating an employee

console.log('=== DEBUGGING EMPLOYEE PERMISSIONS ===');

// Check if we're in the browser
if (typeof window !== 'undefined') {
  // Get current user from localStorage or session
  const authToken = localStorage.getItem('crm-supabase-auth-token');
  console.log('Auth token exists:', !!authToken);
  
  // Check if there's a current user in the CRM context
  // This would need to be run in the browser console where the app is loaded
  console.log('To debug permissions:');
  console.log('1. Create a new employee through the admin interface');
  console.log('2. Check the database to see what permissions were actually saved');
  console.log('3. Log in as the new employee and check their permissions');
  console.log('4. Try to create/edit a lead or customer');
  
  // Function to check permissions (run this in browser console)
  window.debugPermissions = function() {
    // This assumes the CRM context is available
    const currentUser = window.crmContext?.currentUser;
    if (currentUser) {
      console.log('Current User:', currentUser);
      console.log('User Role:', currentUser.role);
      console.log('User Permissions:', currentUser.permissions);
      
      // Check specific permissions
      console.log('=== PERMISSION BREAKDOWN ===');
      console.log('viewLeads:', currentUser.permissions?.viewLeads);
      console.log('createLeads:', currentUser.permissions?.createLeads);
      console.log('editLeads:', currentUser.permissions?.editLeads);
      console.log('deleteLeads:', currentUser.permissions?.deleteLeads);
      console.log('viewCustomers:', currentUser.permissions?.viewCustomers);
      console.log('createCustomers:', currentUser.permissions?.createCustomers);
      console.log('editCustomers:', currentUser.permissions?.editCustomers);
      console.log('deleteCustomers:', currentUser.permissions?.deleteCustomers);
      
      return currentUser.permissions;
    } else {
      console.log('No current user found');
      return null;
    }
  };
  
  console.log('Run debugPermissions() in the console to check current user permissions');
} else {
  console.log('This script should be run in the browser console');
}
