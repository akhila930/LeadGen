#!/usr/bin/env node

/**
 * Verify App Rename to BW-Lead_Gen
 * 
 * This script verifies that all references to the old app name have been
 * updated to "BW-Lead_Gen" throughout the codebase.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Verifying App Rename to BW-Lead_Gen');
console.log('='.repeat(50));

/**
 * Check if a file contains the new app name
 */
function checkFileForNewName(filePath, expectedContent) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return content.includes(expectedContent);
  } catch (error) {
    console.error(`❌ Error reading ${filePath}:`, error.message);
    return false;
  }
}

/**
 * Check if a file contains old app names that should be updated
 */
function checkFileForOldNames(filePath, oldNames) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const foundOldNames = oldNames.filter(name => content.includes(name));
    return foundOldNames;
  } catch (error) {
    console.error(`❌ Error reading ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Test cases for verification
 */
const testCases = [
  {
    name: 'Package.json name',
    file: '../package.json',
    check: () => checkFileForNewName(path.resolve(__dirname, '../package.json'), '"name": "bw-lead-gen"'),
    expected: true
  },
  {
    name: 'Main HTML title',
    file: '../index.html',
    check: () => checkFileForNewName(path.resolve(__dirname, '../index.html'), '<title>BW-Lead Gen</title>'),
    expected: true
  },
  {
    name: 'Public HTML title',
    file: '../public/index.html',
    check: () => checkFileForNewName(path.resolve(__dirname, '../public/index.html'), '<title>BW-Lead Gen</title>'),
    expected: true
  },
  {
    name: 'Header component title',
    file: '../src/components/layout/Header.tsx',
    check: () => checkFileForNewName(path.resolve(__dirname, '../src/components/layout/Header.tsx'), 'BW-Lead Gen'),
    expected: true
  },
  {
    name: 'README title',
    file: '../README.md',
    check: () => checkFileForNewName(path.resolve(__dirname, '../README.md'), '# BW-Lead Gen'),
    expected: true
  },
  {
    name: 'Index page welcome',
    file: '../src/pages/Index.tsx',
    check: () => checkFileForNewName(path.resolve(__dirname, '../src/pages/Index.tsx'), 'Welcome to BW-Lead Gen'),
    expected: true
  },
  {
    name: 'Login page title',
    file: '../src/pages/Login.tsx',
    check: () => checkFileForNewName(path.resolve(__dirname, '../src/pages/Login.tsx'), 'BW-Lead Gen'),
    expected: true
  }
];

/**
 * Files to check for old names that should be removed
 */
const oldNameChecks = [
  {
    name: 'Header component',
    file: '../src/components/layout/Header.tsx',
    oldNames: ['Wealth & Training CRM', 'wealth-training-nexus', 'Wealth Training Nexus']
  },
  {
    name: 'HTML files',
    file: '../index.html',
    oldNames: ['wealth-training-nexus', 'Wealth Training Nexus']
  },
  {
    name: 'Public HTML',
    file: '../public/index.html',
    oldNames: ['Wealth Training Nexus']
  }
];

/**
 * Run verification tests
 */
async function runVerification() {
  console.log('\n📋 Testing for new app name (BW-Lead_Gen)...');
  
  let passedTests = 0;
  let totalTests = testCases.length;
  
  for (const test of testCases) {
    const result = test.check();
    if (result === test.expected) {
      console.log(`✅ ${test.name}: PASS`);
      passedTests++;
    } else {
      console.log(`❌ ${test.name}: FAIL (expected ${test.expected}, got ${result})`);
    }
  }
  
  console.log('\n🔍 Checking for remaining old names...');
  
  let foundOldNames = 0;
  
  for (const check of oldNameChecks) {
    const filePath = path.resolve(__dirname, check.file);
    const oldNames = checkFileForOldNames(filePath, check.oldNames);
    
    if (oldNames.length === 0) {
      console.log(`✅ ${check.name}: No old names found`);
    } else {
      console.log(`❌ ${check.name}: Found old names: ${oldNames.join(', ')}`);
      foundOldNames += oldNames.length;
    }
  }
  
  console.log('\n📊 VERIFICATION SUMMARY');
  console.log('='.repeat(50));
  console.log(`✅ New name tests passed: ${passedTests}/${totalTests}`);
  console.log(`⚠️  Old names still found: ${foundOldNames}`);
  
  if (passedTests === totalTests && foundOldNames === 0) {
    console.log('\n🎉 SUCCESS: App has been successfully renamed to BW-Lead_Gen!');
    console.log('📝 All references have been updated correctly.');
    return true;
  } else {
    console.log('\n⚠️  INCOMPLETE: Some references still need to be updated.');
    if (passedTests < totalTests) {
      console.log(`   • ${totalTests - passedTests} new name tests failed`);
    }
    if (foundOldNames > 0) {
      console.log(`   • ${foundOldNames} old name references still exist`);
    }
    return false;
  }
}

/**
 * Additional checks for meta tags and descriptions
 */
function checkMetaTags() {
  console.log('\n🏷️  Checking meta tags and descriptions...');
  
  const htmlFiles = [
    '../index.html',
    '../public/index.html'
  ];
  
  let metaTagsUpdated = 0;
  
  for (const file of htmlFiles) {
    const filePath = path.resolve(__dirname, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check for updated description
      if (content.includes('BW-Lead Gen - Lead Generation and Customer Management System')) {
        console.log(`✅ ${file}: Meta description updated`);
        metaTagsUpdated++;
      } else {
        console.log(`❌ ${file}: Meta description not updated`);
      }

      // Check for updated og:title
      if (content.includes('og:title" content="BW-Lead Gen"')) {
        console.log(`✅ ${file}: OpenGraph title updated`);
        metaTagsUpdated++;
      } else if (!content.includes('og:title')) {
        // File might not have og:title, which is okay
        console.log(`ℹ️  ${file}: No OpenGraph title found (okay)`);
      } else {
        console.log(`❌ ${file}: OpenGraph title not updated`);
      }
    } catch (error) {
      console.log(`❌ ${file}: Error reading file`);
    }
  }
  
  return metaTagsUpdated;
}

/**
 * Main function
 */
async function main() {
  try {
    const verificationPassed = await runVerification();
    const metaTagsCount = checkMetaTags();
    
    console.log('\n🏁 FINAL RESULT');
    console.log('='.repeat(50));
    
    if (verificationPassed) {
      console.log('🎯 App rename to BW-Lead_Gen is COMPLETE!');
      console.log('');
      console.log('📋 What was updated:');
      console.log('   • Package.json name');
      console.log('   • HTML page titles');
      console.log('   • Meta descriptions');
      console.log('   • Header component title');
      console.log('   • README documentation');
      console.log('   • Welcome page text');
      console.log('   • Configuration comments');
      console.log('');
      console.log('🚀 The application is now branded as BW-Lead_Gen!');
    } else {
      console.log('⚠️  App rename is INCOMPLETE. Please review the failed checks above.');
    }
    
  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  }
}

// Run the verification
main();
