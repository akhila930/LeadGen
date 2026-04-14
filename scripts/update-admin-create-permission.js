const { query } = require('../server/db');

async function updateAdminCreatePermission() {
  try {
    console.log('🔄 Updating admin users to have createAdmin permission...');
    
    // Get all admin users
    const result = await query('SELECT id, name, email, permissions FROM users WHERE role = $1', ['admin']);
    
    console.log(`📊 Found ${result.rows.length} admin users to update`);
    
    for (const user of result.rows) {
      try {
        // Parse existing permissions
        let permissions = {};
        if (user.permissions) {
          permissions = typeof user.permissions === 'string' 
            ? JSON.parse(user.permissions) 
            : user.permissions;
        }
        
        // Update createAdmin permission
        permissions.createAdmin = true;
        
        // Update in database
        await query(
          'UPDATE users SET permissions = $1 WHERE id = $2',
          [JSON.stringify(permissions), user.id]
        );
        
        console.log(`✅ Updated permissions for admin: ${user.name} (${user.email})`);
      } catch (userError) {
        console.error(`❌ Error updating user ${user.name}:`, userError.message);
      }
    }
    
    console.log('🎉 Successfully updated all admin permissions');
    console.log('📝 Admins can now create other admin users');
    
  } catch (error) {
    console.error('💥 Error updating admin permissions:', error);
  } finally {
    process.exit();
  }
}

// Run the update
updateAdminCreatePermission();
