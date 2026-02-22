#!/usr/bin/env node

/**
 * Test script to verify APNs configuration
 * Run: node test-apns.js
 */

const fs = require('fs');
const path = require('path');

// Simple .env parser
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, '');
        process.env[key] = value;
      }
    });
  }
}

loadEnv();

console.log('🔍 Testing APNs Configuration...\n');

// Check environment variables
const checks = {
  'APNS_KEY_PATH': process.env.APNS_KEY_PATH || './apns-key.p8',
  'APNS_KEY_ID': process.env.APNS_KEY_ID || '4N99C6VZ4Q',
  'APNS_TEAM_ID': process.env.APNS_TEAM_ID || 'WGM5LN2CCW',
  'APNS_BUNDLE_ID': process.env.APNS_BUNDLE_ID || 'hainanmandi.Roomlet',
};

// Check if key file exists in current directory
const keyFileInDir = './apns-key.p8';
if (!process.env.APNS_KEY_PATH && fs.existsSync(keyFileInDir)) {
  checks.APNS_KEY_PATH = keyFileInDir;
  console.log('ℹ️  Found apns-key.p8 in current directory, using it for test\n');
}

let allPassed = true;

console.log('📋 Environment Variables:');
for (const [key, value] of Object.entries(checks)) {
  if (value) {
    console.log(`  ✅ ${key}: ${value}`);
  } else {
    console.log(`  ❌ ${key}: Not set`);
    allPassed = false;
  }
}

console.log('\n📁 Key File Check:');
if (checks.APNS_KEY_PATH) {
  const keyPath = path.resolve(process.cwd(), checks.APNS_KEY_PATH);
  if (fs.existsSync(keyPath)) {
    console.log(`  ✅ Key file exists: ${keyPath}`);
    try {
      const keyContent = fs.readFileSync(keyPath, 'utf8');
      if (keyContent.includes('BEGIN PRIVATE KEY')) {
        console.log('  ✅ Key file format is valid (contains PRIVATE KEY)');
      } else {
        console.log('  ⚠️  Key file exists but format may be invalid');
        allPassed = false;
      }
    } catch (error) {
      console.log(`  ❌ Cannot read key file: ${error.message}`);
      allPassed = false;
    }
  } else {
    console.log(`  ❌ Key file not found: ${keyPath}`);
    allPassed = false;
  }
} else {
  console.log('  ⚠️  APNS_KEY_PATH not set, skipping file check');
}

console.log('\n📦 Package Check:');
try {
  const apn = require('apn');
  console.log(`  ✅ 'apn' package installed: ${apn.version || 'unknown version'}`);
} catch (error) {
  console.log(`  ❌ 'apn' package not found. Run: npm install apn`);
  allPassed = false;
}

console.log('\n🧪 APNs Provider Test:');
if (allPassed) {
  try {
    const apn = require('apn');
    const keyPath = path.resolve(process.cwd(), checks.APNS_KEY_PATH);
    const key = fs.readFileSync(keyPath, 'utf8');
    
    const provider = new apn.Provider({
      token: {
        key,
        keyId: checks.APNS_KEY_ID,
        teamId: checks.APNS_TEAM_ID,
      },
      production: process.env.NODE_ENV === 'production',
    });
    
    console.log('  ✅ APNs Provider created successfully');
    console.log(`  ✅ Production mode: ${process.env.NODE_ENV === 'production'}`);
    console.log(`  ✅ Bundle ID: ${checks.APNS_BUNDLE_ID || 'com.roomlet.app'}`);
  } catch (error) {
    console.log(`  ❌ Failed to create APNs Provider: ${error.message}`);
    allPassed = false;
  }
} else {
  console.log('  ⚠️  Skipping provider test (configuration incomplete)');
}

console.log('\n' + '='.repeat(50));
if (allPassed) {
  console.log('✅ All checks passed! APNs is configured correctly.');
  console.log('\n💡 Next steps:');
  console.log('  1. Make sure device tokens are registered via iOS app');
  console.log('  2. Test by sending a message or notification');
  console.log('  3. Check server logs for APNs send results');
} else {
  console.log('❌ Some checks failed. Please fix the issues above.');
  console.log('\n💡 Common fixes:');
  console.log('  - Add missing environment variables to .env');
  console.log('  - Upload apns-key.p8 file to server');
  console.log('  - Run: npm install apn');
}
console.log('='.repeat(50));

process.exit(allPassed ? 0 : 1);

