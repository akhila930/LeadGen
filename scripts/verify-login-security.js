#!/usr/bin/env node

/**
 * Verify Login Security
 * 
 * This script specifically verifies that the login page is secure
 * and does not expose any hardcoded credentials.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔒 Verifying Login Page Security');
console.log('='.repeat(40));

/**
 * Check LoginForm component for security issues
 */
function checkLoginFormSecurity() {
  console.log('\n🔍 Checking LoginForm component...');
  
  const loginFormPath = path.resolve(__dirname, '..', 'src', 'components', 'auth', 'LoginForm.tsx');
  
  if (!fs.existsSync(loginFormPath)) {
    console.log('❌ LoginForm.tsx not found');
    return false;
  }
  
  try {
    const content = fs.readFileSync(loginFormPath, 'utf8');
    
    // Check for hardcoded credentials
    const securityChecks = [
      {
        name: 'No hardcoded email',
        pattern: /email:\s*['"](developer@|admin@|test@)[^'"]*['"]/i,
        shouldNotExist: true
      },
      {
        name: 'No hardcoded password',
        pattern: /password:\s*['"][^'"]{3,}['"]/i,
        shouldNotExist: true
      },
      {
        name: 'Empty email default',
        pattern: /email:\s*['"]['"],?/,
        shouldExist: true
      },
      {
        name: 'Empty password default',
        pattern: /password:\s*['"]['"],?/,
        shouldExist: true
      },
      {
        name: 'No developer comments',
        pattern: /\/\/.*pre-fill.*testing/i,
        shouldNotExist: true
      }
    ];
    
    let allPassed = true;
    
    for (const check of securityChecks) {
      const matches = content.match(check.pattern);
      const hasMatches = matches && matches.length > 0;
      
      if (check.shouldExist && !hasMatches) {
        console.log(`❌ ${check.name}: FAIL (expected to find pattern)`);
        allPassed = false;
      } else if (check.shouldNotExist && hasMatches) {
        console.log(`❌ ${check.name}: FAIL (found security issue)`);
        console.log(`   Found: ${matches[0]}`);
        allPassed = false;
      } else {
        console.log(`✅ ${check.name}: PASS`);
      }
    }
    
    return allPassed;
  } catch (error) {
    console.error('❌ Error reading LoginForm:', error.message);
    return false;
  }
}

/**
 * Check Login page component
 */
function checkLoginPageSecurity() {
  console.log('\n🔍 Checking Login page...');
  
  const loginPagePath = path.resolve(__dirname, '..', 'src', 'pages', 'Login.tsx');
  
  if (!fs.existsSync(loginPagePath)) {
    console.log('❌ Login.tsx not found');
    return false;
  }
  
  try {
    const content = fs.readFileSync(loginPagePath, 'utf8');
    
    // Check for proper branding
    const brandingChecks = [
      {
        name: 'Correct app name',
        pattern: /BW-Lead Gen/,
        shouldExist: true
      },
      {
        name: 'No old branding',
        pattern: /Wealth.*Training.*CRM/i,
        shouldNotExist: true
      },
      {
        name: 'Proper description',
        pattern: /Lead Generation and Customer Management System/,
        shouldExist: true
      }
    ];
    
    let allPassed = true;
    
    for (const check of brandingChecks) {
      const matches = content.match(check.pattern);
      const hasMatches = matches && matches.length > 0;
      
      if (check.shouldExist && !hasMatches) {
        console.log(`❌ ${check.name}: FAIL (expected to find pattern)`);
        allPassed = false;
      } else if (check.shouldNotExist && hasMatches) {
        console.log(`❌ ${check.name}: FAIL (found old branding)`);
        allPassed = false;
      } else {
        console.log(`✅ ${check.name}: PASS`);
      }
    }
    
    return allPassed;
  } catch (error) {
    console.error('❌ Error reading Login page:', error.message);
    return false;
  }
}

/**
 * Check for any remaining test files with credentials
 */
function checkForTestFiles() {
  console.log('\n🔍 Checking for dangerous test files...');
  
  const projectRoot = path.resolve(__dirname, '..');
  const dangerousFiles = [
    'test-developer-login.js',
    'test-admin-creation.js',
    'test-direct-login.js',
    'test-login.js',
    'public/test-auth.html',
    'scripts/test-auth.js'
  ];
  
  let foundDangerousFiles = [];
  
  for (const file of dangerousFiles) {
    const filePath = path.join(projectRoot, file);
    if (fs.existsSync(filePath)) {
      foundDangerousFiles.push(file);
    }
  }
  
  if (foundDangerousFiles.length === 0) {
    console.log('✅ No dangerous test files found');
    return true;
  } else {
    console.log(`❌ Found ${foundDangerousFiles.length} dangerous test files:`);
    foundDangerousFiles.forEach(file => console.log(`   • ${file}`));
    return false;
  }
}

/**
 * Check .gitignore for environment file protection
 */
function checkGitignoreSecurity() {
  console.log('\n🔍 Checking .gitignore security...');
  
  const gitignorePath = path.resolve(__dirname, '..', '.gitignore');
  
  if (!fs.existsSync(gitignorePath)) {
    console.log('❌ .gitignore not found');
    return false;
  }
  
  try {
    const content = fs.readFileSync(gitignorePath, 'utf8');
    
    const requiredEntries = ['.env.local', '.env'];
    let allProtected = true;
    
    for (const entry of requiredEntries) {
      if (content.includes(entry)) {
        console.log(`✅ ${entry} is protected`);
      } else {
        console.log(`❌ ${entry} is NOT protected`);
        allProtected = false;
      }
    }
    
    return allProtected;
  } catch (error) {
    console.error('❌ Error reading .gitignore:', error.message);
    return false;
  }
}

/**
 * Main verification function
 */
async function main() {
  const tests = [
    { name: 'LoginForm Security', fn: checkLoginFormSecurity },
    { name: 'Login Page Branding', fn: checkLoginPageSecurity },
    { name: 'Test Files Cleanup', fn: checkForTestFiles },
    { name: 'Gitignore Security', fn: checkGitignoreSecurity }
  ];
  
  let passedTests = 0;
  
  for (const test of tests) {
    const result = test.fn();
    if (result) {
      passedTests++;
    }
  }
  
  console.log('\n🏆 LOGIN SECURITY VERIFICATION');
  console.log('='.repeat(40));
  console.log(`✅ Passed: ${passedTests}/${tests.length} tests`);
  console.log(`❌ Failed: ${tests.length - passedTests}/${tests.length} tests`);
  
  if (passedTests === tests.length) {
    console.log('\n🎉 LOGIN PAGE IS SECURE!');
    console.log('✅ No hardcoded credentials found');
    console.log('✅ Proper branding implemented');
    console.log('✅ Dangerous test files removed');
    console.log('✅ Environment files protected');
    console.log('\n🔒 The login page is safe for production use.');
  } else {
    console.log('\n⚠️  SECURITY ISSUES FOUND!');
    console.log('🚨 Please address the failed tests above.');
    console.log('🔒 Do not deploy until all security issues are resolved.');
  }
  
  return passedTests === tests.length;
}

// Run the verification
main().catch(console.error);
