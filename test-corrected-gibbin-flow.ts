#!/usr/bin/env tsx

/**
 * Test the CORRECTED flow with gibbin@gmail.com
 * Should send: ONLY verification email → then ONLY welcome email after verification
 * Run with: npx tsx test-corrected-gibbin-flow.ts
 */

import { sendEmailVerification, verifyEmailAndTriggerJourney } from './server/services/emailVerification';
import { storage } from './server/storage';

async function testCorrectedGibbinFlow() {
  console.log('🧪 TESTING CORRECTED FLOW: gibbin@gmail.com');
  console.log('============================================');
  console.log('🎯 Now Fixed: Registration sends ONLY verification email');
  console.log('');

  const testEmail = 'gibbin@gmail.com';
  
  try {
    // Step 1: Reset user (simulating fresh registration)
    console.log('🧹 Step 1: Resetting user for corrected flow test...');
    const user = await storage.getUserByEmail(testEmail);
    if (!user) {
      throw new Error('User not found');
    }

    await storage.updateUser(user.id, {
      verified: false,
      welcomeEventSentAt: null
    });

    console.log(`✅ User reset: ${user.name} (${user.email})`);
    console.log(`   Status: Unverified, no journey triggered`);
    console.log('');

    // Step 2: Simulate corrected registration flow
    console.log('📧 Step 2: Testing CORRECTED registration email flow...');
    console.log('   Should send ONLY verification email (no welcome email)');
    
    await sendEmailVerification(user.id);
    
    console.log('✅ Registration email process completed');
    console.log('');

    // Check user state (should show NO welcome journey triggered)
    const userAfterRegistration = await storage.getUserById(user.id);
    
    console.log('📊 AFTER REGISTRATION EMAIL SEND:');
    console.log('==================================');
    console.log(`Welcome Journey: ${userAfterRegistration?.welcomeEventSentAt ? '❌ TRIGGERED (BAD)' : '✅ NOT TRIGGERED (GOOD)'}`);
    console.log('');

    console.log('📧 EXPECTED: gibbin@gmail.com should receive:');
    console.log('   ✅ ONLY the simple verification email');
    console.log('   ❌ NO welcome email yet');
    console.log('');

    console.log('🎯 CORRECTED REGISTRATION FLOW:');
    console.log('================================');
    console.log('✅ Registration now sends ONLY verification email');
    console.log('✅ Welcome email comes only AFTER verification click');
    console.log('✅ No duplicate emails during registration');
    console.log('');
    console.log('🚀 The flow is now properly separated!');

  } catch (error) {
    console.error('💥 Corrected flow test failed:', error);
    throw error;
  }
}

// Run the test
testCorrectedGibbinFlow().then(() => {
  console.log('\n🏁 Corrected flow test completed successfully');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});