#!/usr/bin/env node

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';

console.log('🧪 Testing Complete BoldSign Integration');
console.log('=' .repeat(60));

async function testBoldsignConfiguration() {
  try {
    console.log('📋 Testing BoldSign configuration...');
    
    const response = await fetch(`${BASE_URL}/api/boldsign/creator-agreement`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Test Creator',
        email: 'test@example.com'
      })
    });

    const result = await response.json();
    
    if (response.ok && result.success) {
      console.log('✅ BoldSign API is configured and working');
      console.log('Document ID:', result.documentId);
      console.log('Embedded signing URL available:', !!result.embeddedSigningUrl);
      return true;
    } else {
      console.log('❌ BoldSign API not working:', result.message);
      console.log('Error details:', result.error);
      return false;
    }
    
  } catch (error) {
    console.error('❌ BoldSign configuration test failed:', error.message);
    return false;
  }
}

async function testAtomicRegistrationWithBoldsign() {
  try {
    console.log('\n📝 Testing atomic registration with BoldSign integration...');
    
    const testEmail = `test-complete-${Date.now()}@somethingmassive.com`;
    const registrationData = {
      email: testEmail,
      password: 'TestPassword123!',
      name: 'Complete Test Creator',
      role: 'creator',
      displayName: 'Complete Test Creator',
      bio: 'Testing complete BoldSign integration',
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
    
    const response = await fetch(`${BASE_URL}/api/creators/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(registrationData)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Atomic registration successful!');
      console.log('User ID:', result.user?.id);
      console.log('Creator Profile ID:', result.creatorProfile?.id);
      
      if (result.boldsignDocument) {
        console.log('✅ BoldSign document created!');
        console.log('Document ID:', result.boldsignDocument.documentId);
        console.log('Embedded signing URL available:', !!result.boldsignDocument.embeddedSigningUrl);
        return { success: true, hasBoldsign: true, userId: result.user?.id };
      } else {
        console.log('⚠️ Registration successful but no BoldSign document created');
        return { success: true, hasBoldsign: false, userId: result.user?.id };
      }
    } else {
      console.log('❌ Registration failed:', result.message);
      return { success: false, hasBoldsign: false };
    }
    
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    return { success: false, hasBoldsign: false };
  }
}

async function cleanupTestData(userId) {
  if (!userId) return;
  
  try {
    console.log('\n🧹 Cleaning up test data...');
    
    // Delete via admin endpoint (would need auth in real scenario)
    const deleteResponse = await fetch(`${BASE_URL}/api/admin/delete-user-by-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: `test-complete-${Date.now()}@somethingmassive.com`
      })
    });
    
    if (deleteResponse.ok) {
      console.log('✅ Test data cleaned up successfully');
    } else {
      console.log('⚠️ Could not clean up test data - manual cleanup may be needed');
    }
  } catch (error) {
    console.log('⚠️ Cleanup failed:', error.message);
  }
}

async function runCompleteTests() {
  console.log('Starting complete BoldSign integration tests...\n');
  
  // Test 1: BoldSign API Configuration
  const boldsignConfigured = await testBoldsignConfiguration();
  
  // Test 2: Atomic Registration with BoldSign
  const registrationResult = await testAtomicRegistrationWithBoldsign();
  
  // Cleanup
  if (registrationResult.userId) {
    await cleanupTestData(registrationResult.userId);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('TEST RESULTS:');
  console.log(`BoldSign API Configuration: ${boldsignConfigured ? '✅ CONFIGURED' : '❌ NOT CONFIGURED'}`);
  console.log(`Atomic Creator Registration: ${registrationResult.success ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`BoldSign Document Creation: ${registrationResult.hasBoldsign ? '✅ WORKING' : '⚠️ NOT WORKING'}`);
  
  if (boldsignConfigured && registrationResult.success && registrationResult.hasBoldsign) {
    console.log('\n🎉 Complete BoldSign integration is fully operational!');
    console.log('✅ Atomic creator registration creates user, profile, and BoldSign agreement in one flow');
  } else if (registrationResult.success) {
    console.log('\n⚠️ Registration works but BoldSign integration needs configuration');
    console.log('💡 Check BOLDSIGN_API_KEY and BOLDSIGN_API_URL environment variables');
  } else {
    console.log('\n❌ Tests failed. Check error messages above.');
    process.exit(1);
  }
}

runCompleteTests().catch(console.error);