#!/usr/bin/env tsx

/**
 * Test the corrected verification flow with proper email separation
 * This should send: Simple verification → Beautiful OneSignal journey
 * Run with: npx tsx test-proper-verification-flow.ts
 */

import { sendEmailVerification, verifyEmailAndTriggerJourney } from './server/services/emailVerification';
import { storage } from './server/storage';

async function testProperVerificationFlow() {
  console.log('🧪 Testing CORRECTED Verification Flow');
  console.log('====================================');
  console.log('🎯 Should Send: Simple Verification → Beautiful Journey');
  console.log('');

  const testEmail = 'gibbin@gmail.com';
  
  try {
    // Reset user to unverified state
    console.log('🧹 Resetting gibbin@gmail.com to unverified...');
    const user = await storage.getUserByEmail(testEmail);
    if (!user) {
      throw new Error('User not found');
    }

    await storage.updateUser(user.id, {
      verified: false,
      welcomeEventSentAt: null
    });
    console.log('✅ User reset to unverified state');
    console.log('');

    // Send corrected verification email
    console.log('📧 Sending CORRECTED verification email...');
    await sendEmailVerification(user.id);
    console.log('✅ Simple verification email sent');
    console.log('');

    console.log('🎯 EXPECTED EMAILS:');
    console.log('===================');
    console.log('📧 First Email (just sent): Simple verification with link');
    console.log('📧 Second Email (after verification): Beautiful OneSignal journey');
    console.log('');
    console.log('👀 Check gibbin@gmail.com for the simple verification email');
    console.log('   It should be plain text asking you to verify your email');
    console.log('   NOT the beautiful welcome email you showed me');

  } catch (error) {
    console.error('💥 Corrected verification test failed:', error);
    throw error;
  }
}

// Run the test
testProperVerificationFlow().then(() => {
  console.log('\n🏁 Corrected verification flow test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});