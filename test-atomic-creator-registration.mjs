#!/usr/bin/env node

import fetch from 'node-fetch';
import { randomUUID } from 'crypto';

const BASE_URL = 'http://localhost:5000';

// Test data
const testEmail = `test-creator-${Date.now()}@somethingmassive.com`;
const testData = {
  // User account data
  email: testEmail,
  password: 'TestPassword123!',
  name: 'Test Creator',
  role: 'creator',
  // Creator profile data
  displayName: 'Test Creator',
  bio: 'Test creator for atomic registration',
  location: 'Los Angeles, CA',
  website: 'https://testcreator.com',
  primaryPlatform: 'instagram',
  experienceLevel: 'emerging',
  contentNiches: ['lifestyle', 'travel'],
  followersCount: 10000,
  averageViews: 5000,
  collaborationRate: 500,
  availableForWork: true
};

console.log('🧪 Testing Atomic Creator Registration with BoldSign Integration');
console.log('=' .repeat(60));

async function testAtomicCreatorRegistration() {
  try {
    console.log('📝 Testing atomic creator registration...');
    console.log(`Email: ${testEmail}`);
    
    const response = await fetch(`${BASE_URL}/api/creators/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Registration successful!');
      console.log('User ID:', result.user?.id);
      console.log('Creator Profile ID:', result.creatorProfile?.id);
      console.log('BoldSign Document ID:', result.boldsignDocument?.documentId);
      console.log('Signature URL available:', !!result.boldsignDocument?.embeddedSigningUrl);
      
      // Clean up - delete the test user
      if (result.user?.id) {
        console.log('\n🧹 Cleaning up test data...');
        
        // Delete user (this should cascade to creator profile)
        const deleteResponse = await fetch(`${BASE_URL}/api/admin/users/${result.user.id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          }
        });
        
        if (deleteResponse.ok) {
          console.log('✅ Test data cleaned up successfully');
        } else {
          console.log('⚠️ Could not clean up test data - manual cleanup may be needed');
        }
      }
      
      return true;
    } else {
      console.log('❌ Registration failed:', result.message || result.error);
      console.log('Response details:', result);
      return false;
    }
    
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('Starting atomic creator registration tests...\n');
  
  const testPassed = await testAtomicCreatorRegistration();
  
  console.log('\n' + '='.repeat(60));
  console.log('TEST RESULTS:');
  console.log(`Atomic Creator Registration: ${testPassed ? '✅ PASSED' : '❌ FAILED'}`);
  
  if (testPassed) {
    console.log('\n🎉 All tests passed! Atomic creator registration with BoldSign is working correctly.');
  } else {
    console.log('\n⚠️ Tests failed. Check the error messages above.');
    process.exit(1);
  }
}

runTests().catch(console.error);