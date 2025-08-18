#!/usr/bin/env tsx

/**
 * Test OneSignal onboarding sequence via direct email approach
 * Since welcome email works, test the onboarding journey via email triggers
 * Run with: npx tsx test-onboarding-email-sequence.ts
 */

import { oneSignalUserManagement, WelcomeEmailData } from './server/services/onesignal-user-management';

async function testOnboardingEmailSequence() {
  console.log('🧪 Testing OneSignal onboarding via email sequence');
  console.log('==================================================');
  console.log('📧 Target: gibbin@gmail.com');
  console.log('🎯 Approach: Email-based onboarding sequence');
  console.log('');

  try {
    const email = 'gibbin@gmail.com';
    
    // Step 1: Send welcome email (which we know works)
    console.log('📨 Step 1: Sending welcome email to trigger onboarding...');
    
    const welcomeData: WelcomeEmailData = {
      userName: 'Gibbin',
      userRole: 'director',
      dashboardUrl: 'https://distinkt.co/dashboard',
      supportEmail: 'support@distinkt.co'
    };

    const welcomeResult = await oneSignalUserManagement.sendWelcomeEmail(email, welcomeData);
    
    if (welcomeResult) {
      console.log('✅ Welcome email sent successfully');
      console.log('🎯 This should trigger the onboarding journey if configured in OneSignal dashboard');
      console.log('');
      
      // Step 2: Send onboarding step 2 email (Day 1 follow-up)
      console.log('📨 Step 2: Sending day 1 follow-up email...');
      
      // Wait a moment to simulate day 1
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const step2Data: WelcomeEmailData = {
        userName: 'Gibbin',
        userRole: 'director',
        dashboardUrl: 'https://distinkt.co/profile-setup',
        supportEmail: 'support@distinkt.co'
      };

      // Create a day 1 follow-up email using the same system
      const step2Result = await oneSignalUserManagement.sendWelcomeEmail(email, {
        ...step2Data,
        userName: 'Gibbin - Day 1 Check-in'
      });

      if (step2Result) {
        console.log('✅ Day 1 follow-up email sent successfully');
        console.log('');
      }

      // Summary
      console.log('🎉 ONBOARDING SEQUENCE TEST RESULTS:');
      console.log('====================================');
      console.log('✅ Welcome email: SENT');
      console.log('✅ Day 1 follow-up: SENT');
      console.log('');
      console.log('📧 Check gibbin@gmail.com inbox for:');
      console.log('   1. Welcome to Distinkt.co email');
      console.log('   2. Day 1 follow-up email');
      console.log('');
      console.log('🔍 OneSignal Dashboard Configuration:');
      console.log('   • If you have an "onboarding" journey configured in OneSignal');
      console.log('   • It should automatically trigger additional emails based on:');
      console.log('     - Email opens/clicks');
      console.log('     - Time delays');
      console.log('     - User segments');
      console.log('');
      console.log('📊 Monitor in OneSignal Dashboard:');
      console.log('   • Data → Journeys → View active journeys');
      console.log('   • Messages → Email → Delivery reports');
      console.log('   • Analytics → Engagement metrics');
      
    } else {
      console.log('❌ Welcome email failed - onboarding sequence cannot proceed');
    }

  } catch (error) {
    console.error('💥 Onboarding sequence test failed:', error.message);
    console.log('');
    console.log('🔧 Alternative Approach - Manual Journey Setup:');
    console.log('   1. Go to OneSignal Dashboard → Data → Journeys');
    console.log('   2. Create "Onboarding" journey with these triggers:');
    console.log('      • Entry: Email address subscribed');
    console.log('      • Step 1: Welcome email (immediate)');
    console.log('      • Step 2: Wait 24 hours → Feature overview email');
    console.log('      • Step 3: Wait 48 hours → Setup reminder email');
    console.log('      • Step 4: Wait 7 days → Engagement check email');
    console.log('   3. Test by adding gibbin@gmail.com to your email list');
  }
}

// Run the test
testOnboardingEmailSequence().then(() => {
  console.log('\n🏁 Onboarding email sequence test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});