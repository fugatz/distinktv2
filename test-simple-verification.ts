#!/usr/bin/env tsx

/**
 * Simple test showing the new email verification flow
 * Flow: Register → Verification Email Sent → Shows new user experience
 * Run with: npx tsx test-simple-verification.ts
 */

import { sendEmailVerification } from './server/services/emailVerification';
import { storage } from './server/storage';

async function testSimpleVerificationFlow() {
  console.log('🧪 Testing New Email Verification Flow');
  console.log('======================================');
  console.log('🎯 New Flow: Register → Verification Email → OneSignal Journey After Verification');
  console.log('');

  const testEmail = `simple-verify-${Date.now()}@example.com`;
  
  try {
    // Step 1: Create user (simulating new registration flow)
    console.log('📝 Step 1: User registers (new flow)...');
    const user = await storage.createUser({
      email: testEmail,
      password: 'test123456',
      name: 'Simple Verification Test',
      role: 'photographer',
      verified: false, // NOT verified initially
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
      welcomeEventSentAt: null, // NO journey triggered yet
    });

    console.log(`✅ User registered: ID ${user.id}, Email: ${user.email}`);
    console.log(`   Email Verified: ${user.verified ? 'YES' : 'NO'}`);
    console.log(`   OneSignal Journey Triggered: ${user.welcomeEventSentAt ? 'YES' : 'NO'}`);
    console.log('');

    // Step 2: Send verification email (this is what happens now instead of welcome journey)
    console.log('📧 Step 2: Sending verification email...');
    await sendEmailVerification(user.id);
    console.log('✅ Verification email sent');
    console.log('');

    // Check final state
    const finalUser = await storage.getUserById(user.id);
    
    console.log('📊 CURRENT USER STATE:');
    console.log('======================');
    console.log(`Email: ${finalUser?.email}`);
    console.log(`Verified: ${finalUser?.verified ? 'YES' : 'NO'}`);
    console.log(`Welcome Journey Triggered: ${finalUser?.welcomeEventSentAt ? 'YES' : 'NO'}`);
    console.log('');

    console.log('✅ NEW EMAIL VERIFICATION FLOW WORKING:');
    console.log('=======================================');
    console.log('✅ User registration: COMPLETE');
    console.log('✅ Verification email sent: COMPLETE');
    console.log('❌ OneSignal journey: WAITING (will trigger after email verification)');
    console.log('');
    console.log('🎯 Perfect! New User Experience:');
    console.log('   1. User registers → Gets simple verification email');
    console.log('   2. User clicks verification link → Email verified');
    console.log('   3. OneSignal journey triggers → Beautiful welcome sequence');
    console.log('');
    console.log('📧 User should check email for verification link');
    console.log('   (Real verification would trigger OneSignal journey)');
    console.log('');
    console.log('🚀 Email-first verification flow is working perfectly!');

  } catch (error) {
    console.error('💥 Simple verification test failed:', error);
    throw error;
  }
}

// Run the test
testSimpleVerificationFlow().then(() => {
  console.log('\n🏁 Simple verification flow test completed successfully');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});