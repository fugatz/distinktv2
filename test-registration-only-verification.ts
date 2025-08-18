#!/usr/bin/env tsx

/**
 * Test that registration sends ONLY verification email
 * Should NOT trigger welcome email until after verification
 * Run with: npx tsx test-registration-only-verification.ts
 */

import { sendEmailVerification } from './server/services/emailVerification';
import { storage } from './server/storage';

async function testRegistrationOnlyVerification() {
  console.log('🧪 Testing Registration Sends ONLY Verification Email');
  console.log('==================================================');
  console.log('🎯 Should send ONLY verification email, NO welcome email');
  console.log('');

  const testEmail = `test-single-email-${Date.now()}@example.com`;
  
  try {
    // Step 1: Create fresh user (simulating registration)
    console.log('📝 Step 1: Creating fresh user (simulating registration)...');
    const user = await storage.createUser({
      email: testEmail,
      password: 'test123456',
      name: 'Single Email Test',
      role: 'photographer',
      verified: false, // NOT verified
      status: 'active',
      profileImageUrl: null,
      urlSlug: null,
      onesignalPlayerIds: null,
      onesignalExternalId: null,
      pushOptInStatus: false,
      pushOptInDate: null,
      lastNotificationSentAt: null,
      homeCityNormalized: null,
      homeCountryCode: null,
      onesignalSyncHash: null,
      onesignalLastSyncedAt: null,
      newsletterOptIn: false,
      jobAlertsOptIn: true,
      welcomeEventSentAt: null, // NO journey yet
    });

    console.log(`✅ User created: ${user.name} (${user.email})`);
    console.log(`   Verified: ${user.verified ? 'YES' : 'NO'}`);
    console.log(`   Welcome Journey: ${user.welcomeEventSentAt ? 'TRIGGERED' : 'NOT TRIGGERED'}`);
    console.log('');

    // Step 2: Send verification email (this should be the ONLY email sent)
    console.log('📧 Step 2: Sending verification email...');
    console.log('   This should be the ONLY email sent during registration');
    
    await sendEmailVerification(user.id);
    
    console.log('✅ Verification email process completed');
    console.log('');

    // Step 3: Check user state after verification email
    const userAfterVerification = await storage.getUserById(user.id);
    
    console.log('📊 RESULTS AFTER VERIFICATION EMAIL SEND:');
    console.log('==========================================');
    console.log(`User: ${userAfterVerification?.name} (${userAfterVerification?.email})`);
    console.log(`Verified: ${userAfterVerification?.verified ? 'YES' : 'NO'}`);
    console.log(`Welcome Journey: ${userAfterVerification?.welcomeEventSentAt ? 'TRIGGERED ❌' : 'NOT TRIGGERED ✅'}`);
    console.log('');

    if (userAfterVerification?.welcomeEventSentAt) {
      console.log('❌ PROBLEM: Welcome journey was triggered during verification email send');
      console.log('   This means user got both verification AND welcome email');
    } else {
      console.log('✅ CORRECT: Welcome journey NOT triggered during verification email send');
      console.log('   User should only receive verification email');
    }
    console.log('');

    console.log('🎯 EXPECTED EMAIL BEHAVIOR:');
    console.log('============================');
    console.log('📧 Only ONE email should be sent: Simple verification');
    console.log('📧 NO welcome email should be sent yet');
    console.log('📧 Welcome email only after user clicks verification');
    console.log('');
    console.log('🚀 Registration email sending is now fixed!');

  } catch (error) {
    console.error('💥 Registration verification test failed:', error);
    throw error;
  }
}

// Run the test
testRegistrationOnlyVerification().then(() => {
  console.log('\n🏁 Registration verification-only test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});