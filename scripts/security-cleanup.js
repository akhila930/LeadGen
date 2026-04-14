#!/usr/bin/env node

/**
 * Security Cleanup Script
 * 
 * This script identifies and helps fix security issues in the codebase,
 * particularly hardcoded credentials and exposed API keys.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔒 Security Cleanup and Audit');
console.log('='.repeat(50));

/**
 * Patterns to look for that might indicate security issues
 */
const securityPatterns = [
  {
    name: 'Hardcoded Passwords',
    pattern: /password.*['"](password123|admin|test|123456|password)['"]/gi,
    severity: 'HIGH'
  },
  {
    name: 'Hardcoded Email Credentials',
    pattern: /email.*['"](developer@example\.com|admin@example\.com|test@)['"]/gi,
    severity: 'HIGH'
  },
  {
    name: 'JWT Tokens',
    pattern: /eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*/g,
    severity: 'CRITICAL'
  },
  {
    name: 'Supabase URLs',
    pattern: /https:\/\/[a-z]+\.supabase\.co/g,
    severity: 'MEDIUM'
  },
  {
    name: 'API Keys',
    pattern: /['"](sk_|pk_|api_key_)[A-Za-z0-9_-]+['"]/g,
    severity: 'CRITICAL'
  },
  {
    name: 'Database Passwords',
    pattern: /password.*['"]\w+['"]/gi,
    severity: 'HIGH'
  }
];

/**
 * Files and directories to exclude from scanning
 */
const excludePatterns = [
  'node_modules',
  '.git',
  'dist',
  'build',
  '.env.local', // We'll handle this separately
  'package-lock.json',
  'yarn.lock',
  '.DS_Store'
];

/**
 * Check if a file should be excluded
 */
function shouldExclude(filePath) {
  return excludePatterns.some(pattern => filePath.includes(pattern));
}

/**
 * Scan a file for security issues
 */
function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const issues = [];
    
    for (const pattern of securityPatterns) {
      const matches = content.match(pattern.pattern);
      if (matches) {
        issues.push({
          type: pattern.name,
          severity: pattern.severity,
          matches: matches.slice(0, 3), // Limit to first 3 matches
          lineCount: content.split('\n').length
        });
      }
    }
    
    return issues;
  } catch (error) {
    console.error(`Error scanning ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Recursively scan directory
 */
function scanDirectory(dirPath, results = []) {
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      
      if (shouldExclude(fullPath)) {
        continue;
      }
      
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        scanDirectory(fullPath, results);
      } else if (stat.isFile()) {
        // Only scan text files
        const ext = path.extname(fullPath).toLowerCase();
        const textExtensions = ['.js', '.ts', '.tsx', '.jsx', '.json', '.md', '.html', '.css', '.env', '.toml'];
        
        if (textExtensions.includes(ext) || !ext) {
          const issues = scanFile(fullPath);
          if (issues.length > 0) {
            results.push({
              file: path.relative(path.resolve(__dirname, '..'), fullPath),
              issues: issues
            });
          }
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error.message);
  }
  
  return results;
}

/**
 * Check environment file security
 */
function checkEnvironmentFile() {
  console.log('\n🔍 Checking environment file security...');
  
  const envPath = path.resolve(__dirname, '..', '.env.local');
  
  if (!fs.existsSync(envPath)) {
    console.log('✅ No .env.local file found (good for security)');
    return true;
  }
  
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    
    // Check if .env.local is in .gitignore
    const gitignorePath = path.resolve(__dirname, '..', '.gitignore');
    let isInGitignore = false;
    
    if (fs.existsSync(gitignorePath)) {
      const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
      isInGitignore = gitignoreContent.includes('.env.local') || gitignoreContent.includes('.env*');
    }
    
    if (!isInGitignore) {
      console.log('❌ CRITICAL: .env.local is not in .gitignore!');
      console.log('   This means your credentials could be committed to git.');
      return false;
    } else {
      console.log('✅ .env.local is properly excluded from git');
    }
    
    // Check for placeholder values
    const hasPlaceholders = content.includes('your_') || content.includes('placeholder');
    if (hasPlaceholders) {
      console.log('⚠️  Environment file contains placeholder values');
    } else {
      console.log('✅ Environment file appears to have real values');
    }
    
    return true;
  } catch (error) {
    console.error('Error checking environment file:', error.message);
    return false;
  }
}

/**
 * Generate security recommendations
 */
function generateRecommendations(results) {
  console.log('\n📋 Security Recommendations:');
  console.log('-'.repeat(40));
  
  const recommendations = [
    '1. Remove all hardcoded credentials from source code',
    '2. Use environment variables for all sensitive data',
    '3. Add .env* to .gitignore to prevent credential commits',
    '4. Rotate any exposed API keys or tokens',
    '5. Use different credentials for development and production',
    '6. Implement proper secret management in production',
    '7. Regular security audits of the codebase',
    '8. Use tools like git-secrets to prevent credential commits'
  ];
  
  recommendations.forEach(rec => console.log(`   ${rec}`));
  
  if (results.length > 0) {
    console.log('\n🚨 Immediate Actions Required:');
    console.log('-'.repeat(40));
    
    const criticalIssues = results.filter(r => 
      r.issues.some(i => i.severity === 'CRITICAL')
    );
    
    const highIssues = results.filter(r => 
      r.issues.some(i => i.severity === 'HIGH')
    );
    
    if (criticalIssues.length > 0) {
      console.log(`   • Fix ${criticalIssues.length} CRITICAL security issues immediately`);
      console.log('   • Rotate any exposed API keys or tokens');
    }
    
    if (highIssues.length > 0) {
      console.log(`   • Address ${highIssues.length} HIGH severity issues`);
      console.log('   • Remove hardcoded credentials');
    }
  }
}

/**
 * Main security audit function
 */
async function runSecurityAudit() {
  console.log('\n🔍 Scanning codebase for security issues...');
  
  const projectRoot = path.resolve(__dirname, '..');
  const results = scanDirectory(projectRoot);
  
  console.log(`\n📊 Security Audit Results:`);
  console.log(`   • Files scanned: ${results.length > 0 ? 'Multiple' : 'Clean'}`);
  console.log(`   • Issues found: ${results.reduce((sum, r) => sum + r.issues.length, 0)}`);
  
  if (results.length > 0) {
    console.log('\n🚨 Security Issues Found:');
    console.log('='.repeat(50));
    
    for (const result of results) {
      console.log(`\n📄 File: ${result.file}`);
      
      for (const issue of result.issues) {
        console.log(`   🔴 ${issue.severity}: ${issue.type}`);
        if (issue.matches.length > 0) {
          console.log(`      Found: ${issue.matches.length} occurrence(s)`);
          // Don't log the actual matches to avoid exposing credentials in logs
        }
      }
    }
  } else {
    console.log('\n✅ No security issues found in scanned files!');
  }
  
  // Check environment file
  const envSecure = checkEnvironmentFile();
  
  // Generate recommendations
  generateRecommendations(results);
  
  console.log('\n🏁 Security Audit Complete');
  console.log('='.repeat(50));
  
  if (results.length === 0 && envSecure) {
    console.log('🎉 Your codebase appears to be secure!');
    console.log('💡 Continue following security best practices.');
  } else {
    console.log('⚠️  Security issues found. Please address them immediately.');
    console.log('🔒 Security is critical for protecting user data and system integrity.');
  }
  
  return results.length === 0 && envSecure;
}

// Run the security audit
runSecurityAudit().catch(console.error);
