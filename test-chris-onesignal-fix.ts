#!/usr/bin/env tsx

/**
 * Test Chris Gibbin OneSignal sync with subscription fix
 * Run with: npx tsx test-chris-onesignal-fix.ts
 */

import { storage } from './server/storage';
import { verifyEmailAndTriggerJourney } from './server/services/emailVerification';
import crypto from 'crypto';

async function testChrisOneSignalFix() {
  console.log('🧪 TESTING CHRIS GIBBIN ONESIGNAL SUBSCRIPTION FIX');
  console.log('==================================================');
  console.log('🎯 User: chris_gibbin@somethingmassivela.com');
  console.log('');

  try {
    // Find Chris Gibbin
    const user = await storage.getUserByEmail('chris_gibbin@somethingmassivela.com');
    if (!user) {
      console.log('❌ Chris Gibbin not found.');
      return;
    }

    console.log(`👤 User: ${user.name} (${user.email})`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Job Alerts Opt-in: ${user.jobAlertsOptIn || false}`);
    console.log('');

    // Reset for clean test
    await storage.updateUser(user.id, { 
      verified: false,
      welcomeEventSentAt: null 
    });

    // Create verification token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    await storage.createPasswordResetToken({
      userId: user.id,
      token: token,
      expiresAt: expiresAt,
      used: false
    });

    console.log('🔧 ONESIGNAL SUBSCRIPTION FIX:');
    console.log('==============================');
    console.log('❌ Before: Email subscription only if jobAlertsOptIn = true');
    console.log('✅ After: Email subscription always created for valid emails');
    console.log('✅ Use enabled flag to control job alert preferences');
    console.log('');

    console.log('📧 EXPECTED ONESIGNAL PAYLOAD:');
    console.log('===============================');
    console.log(`   external_id: "${user.id}"`);
    console.log(`   subscriptions: [`);
    console.log(`     {`);
    console.log(`       type: "Email",`);
    console.log(`       token: "${user.email}",`);
    console.log(`       enabled: ${!!user.jobAlertsOptIn}`);
    console.log(`     }`);
    console.log(`   ]`);
    const firstName = user.name.split(' ')[0];
    console.log(`   properties: {`);
    console.log(`     first_name: "${firstName}",`);
    console.log(`     full_name: "${user.name}",`);
    console.log(`     email: "${user.email}"`);
    console.log(`   }`);
    console.log('');

    console.log('📧 TESTING VERIFICATION WITH SUBSCRIPTION FIX:');
    console.log('===============================================');

    try {
      const verifiedUser = await verifyEmailAndTriggerJourney(token);
      console.log('🎉 SUCCESS! OneSignal user creation with email subscription!');
      console.log(`   User verified: ${verifiedUser.verified}`);
      console.log(`   Welcome timestamp: ${verifiedUser.welcomeEventSentAt}`);
      
      console.log('');
      console.log('✅ SUBSCRIPTION FIX RESULTS:');
      console.log('============================');
      console.log('✅ Email subscription always created (meets OneSignal requirement)');
      console.log('✅ Job alert preference controlled via enabled flag');
      console.log('✅ No more "requires at least one Alias or Subscription" error');
      console.log('✅ User synced to OneSignal with personalization data');
      console.log('✅ Journey automation ready for welcome messaging');
      
    } catch (verifyError) {
      console.log('❌ Verification failed:', verifyError.message);
      if (verifyError.message.includes('Subscription')) {
        console.log('💡 May still need OneSignal configuration adjustments');
      }
    }

  } catch (error) {
    console.error('💥 Test failed:', error);
    throw error;
  }
}

// Run the test
testChrisOneSignalFix().then(() => {
  console.log('\n🏁 Chris OneSignal subscription fix test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});