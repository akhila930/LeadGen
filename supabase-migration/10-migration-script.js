#!/usr/bin/env node

// Automated Migration Script for Supabase CRM
// Run this script to automatically update your codebase

const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Supabase CRM Migration...\n');

// Step 1: Install required packages
console.log('📦 Installing Supabase packages...');
const { execSync } = require('child_process');

try {
  // Frontend packages
  console.log('Installing frontend packages...');
  execSync('npm install @supabase/supabase-js @supabase/auth-ui-react @supabase/auth-ui-shared', { stdio: 'inherit' });
  
  // Backend packages
  console.log('Installing backend packages...');
  execSync('cd server && npm install @supabase/supabase-js', { stdio: 'inherit' });
  
  console.log('✅ Packages installed successfully\n');
} catch (error) {
  console.error('❌ Error installing packages:', error.message);
  process.exit(1);
}

// Step 2: Create environment files
console.log('📝 Creating environment files...');

const frontendEnvTemplate = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Google OAuth (if using)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
`;

const backendEnvTemplate = `# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Gmail API Configuration
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
GMAIL_REDIRECT_URI=http://localhost:5000/auth/gmail/callback

# App Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Session Configuration (can be removed with Supabase auth)
SESSION_SECRET=your_session_secret_key
`;

// Create .env.local for frontend
if (!fs.existsSync('.env.local')) {
  fs.writeFileSync('.env.local', frontendEnvTemplate);
  console.log('✅ Created .env.local');
} else {
  console.log('⚠️  .env.local already exists, skipping...');
}

// Create .env for backend
if (!fs.existsSync('server/.env')) {
  fs.writeFileSync('server/.env', backendEnvTemplate);
  console.log('✅ Created server/.env');
} else {
  console.log('⚠️  server/.env already exists, skipping...');
}

// Step 3: Copy Supabase configuration files
console.log('\n📁 Setting up Supabase configuration...');

const supabaseConfigDir = 'src/lib/supabase';
if (!fs.existsSync(supabaseConfigDir)) {
  fs.mkdirSync(supabaseConfigDir, { recursive: true });
}

// Copy configuration files
const filesToCopy = [
  { src: 'supabase-migration/06-supabase-config.ts', dest: 'src/lib/supabase/config.ts' },
  { src: 'supabase-migration/08-auth-service.ts', dest: 'src/lib/supabase/auth.ts' },
  { src: 'supabase-migration/09-api-service.ts', dest: 'src/lib/supabase/api.ts' }
];

filesToCopy.forEach(file => {
  if (fs.existsSync(file.src)) {
    fs.copyFileSync(file.src, file.dest);
    console.log(`✅ Copied ${file.dest}`);
  } else {
    console.log(`⚠️  ${file.src} not found, skipping...`);
  }
});

// Step 4: Update package.json scripts
console.log('\n📝 Updating package.json scripts...');

const packageJsonPath = 'package.json';
if (fs.existsSync(packageJsonPath)) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  
  // Add Supabase-related scripts
  packageJson.scripts = {
    ...packageJson.scripts,
    'supabase:start': 'supabase start',
    'supabase:stop': 'supabase stop',
    'supabase:reset': 'supabase db reset',
    'supabase:generate-types': 'supabase gen types typescript --local > src/lib/supabase/types.ts'
  };
  
  fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
  console.log('✅ Updated package.json scripts');
}

// Step 5: Create migration guide
console.log('\n📋 Creating migration checklist...');

const migrationChecklist = `# Supabase Migration Checklist

## ✅ Completed by Script
- [x] Installed Supabase packages
- [x] Created environment files
- [x] Set up Supabase configuration files
- [x] Updated package.json scripts

## 🔄 Manual Steps Required

### 1. Supabase Project Setup
- [ ] Create Supabase project at https://supabase.com
- [ ] Run SQL files in order:
  - [ ] 02-database-schema.sql
  - [ ] 03-row-level-security.sql
  - [ ] 04-database-functions.sql
  - [ ] 05-sample-data.sql (optional)
- [ ] Update environment variables with your Supabase credentials

### 2. Code Updates
- [ ] Update authentication components to use new auth service
- [ ] Update API calls to use new API service
- [ ] Update context providers to use Supabase auth
- [ ] Test all functionality

### 3. Google OAuth Setup (Optional)
- [ ] Configure Google OAuth in Google Cloud Console
- [ ] Update Supabase Auth settings
- [ ] Test Google sign-in

### 4. File Storage Migration
- [ ] Create Supabase storage buckets
- [ ] Migrate existing files to Supabase storage
- [ ] Update file upload/download logic

### 5. Testing
- [ ] Test authentication flow
- [ ] Test all CRUD operations
- [ ] Test permissions and RLS
- [ ] Test real-time features (if implemented)

## 📚 Next Steps
1. Follow the setup instructions in supabase-migration/01-setup-instructions.md
2. Update your environment variables
3. Run the SQL files in your Supabase dashboard
4. Update your code to use the new services
5. Test thoroughly before deploying

## 🆘 Need Help?
- Check the migration files in the supabase-migration/ directory
- Refer to Supabase documentation: https://supabase.com/docs
- Test each component individually
`;

fs.writeFileSync('MIGRATION_CHECKLIST.md', migrationChecklist);
console.log('✅ Created MIGRATION_CHECKLIST.md');

// Step 6: Create backup of current auth files
console.log('\n💾 Creating backup of current files...');

const backupDir = 'backup-before-supabase';
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const filesToBackup = [
  'server/server.ts',
  'server/middleware/auth.ts',
  'src/contexts/AuthContext.tsx',
  'src/services/api.ts'
];

filesToBackup.forEach(file => {
  if (fs.existsSync(file)) {
    const backupPath = path.join(backupDir, file.replace(/\//g, '_'));
    fs.copyFileSync(file, backupPath);
    console.log(`✅ Backed up ${file}`);
  }
});

console.log('\n🎉 Migration preparation complete!');
console.log('\n📋 Next steps:');
console.log('1. Update your environment variables in .env.local and server/.env');
console.log('2. Create your Supabase project and run the SQL files');
console.log('3. Follow the MIGRATION_CHECKLIST.md for detailed steps');
console.log('4. Update your code to use the new Supabase services');
console.log('\n🚀 Happy migrating!');
