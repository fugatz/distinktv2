#!/usr/bin/env tsx

/**
 * Test OneSignal onboarding journey for gibbin@gmail.com
 * Run with: npx tsx test-onboarding-journey.ts
 */

import { oneSignalUserManagement } from './server/services/onesignal-user-management';

async function testOnboardingJourney() {
  console.log('🧪 Testing OneSignal onboarding journey');
  console.log('======================================');
  console.log('📧 Target: gibbin@gmail.com');
  console.log('🎯 Journey: Onboarding automation sequence');
  console.log('');

  try {
    // User data for the journey
    const userData = {
      userName: 'Gibbin',
      userRole: 'director',
      userId: 12345, // Mock user ID for testing
      signupDate: new Date().toISOString().split('T')[0]
    };

    console.log('📋 User data for journey:', {
      email: 'gibbin@gmail.com',
      ...userData
    });
    console.log('');

    // Trigger the onboarding journey
    console.log('🚀 Triggering onboarding journey...');
    const result = await oneSignalUserManagement.triggerOnboardingJourney('gibbin@gmail.com', userData);

    if (result) {
      console.log('');
      console.log('✅ SUCCESS: Onboarding journey triggered successfully!');
      console.log('');
      console.log('📅 What happens next:');
      console.log('   • OneSignal will automatically start the onboarding sequence');
      console.log('   • User will receive timed messages based on journey configuration');
      console.log('   • Journey progress will be tracked via user tags');
      console.log('   • Messages may include: Welcome → Feature intro → Setup reminders');
      console.log('');
      console.log('🔍 Monitor progress in OneSignal dashboard under:');
      console.log('   • Data → Journeys → Active journeys');
      console.log('   • Users → Search for gibbin@gmail.com → View tags');
      console.log('');

      // Simulate onboarding progress updates
      console.log('🧪 Testing progress tracking...');
      
      // Update to step 2
      setTimeout(async () => {
        console.log('📈 Simulating progress to "profile_setup" step...');
        await oneSignalUserManagement.updateOnboardingProgress('gibbin@gmail.com', 'profile_setup', {
          profile_completion_percent: '50'
        });
        console.log('✅ Progress updated: profile_setup');
      }, 2000);

      // Update to step 3
      setTimeout(async () => {
        console.log('📈 Simulating progress to "portfolio_upload" step...');
        await oneSignalUserManagement.updateOnboardingProgress('gibbin@gmail.com', 'portfolio_upload', {
          portfolio_items: '3',
          profile_completion_percent: '80'
        });
        console.log('✅ Progress updated: portfolio_upload');
      }, 4000);

    } else {
      console.log('❌ FAILED: Could not trigger onboarding journey');
      console.log('💡 Possible reasons:');
      console.log('   • OneSignal API configuration issue');
      console.log('   • No "onboarding" journey configured in OneSignal dashboard');
      console.log('   • API rate limiting');
      console.log('');
      console.log('🔧 Troubleshooting steps:');
      console.log('   1. Check OneSignal dashboard → Data → Journeys');
      console.log('   2. Verify journey entry triggers match our tags');
      console.log('   3. Check environment variables for API keys');
    }

  } catch (error) {
    console.error('💥 Error during onboarding journey test:', error.message);
    console.log('');
    console.log('🔧 Common issues:');
    console.log('   • Missing ONESIGNAL_APP_ID or ONESIGNAL_REST_API_KEY');
    console.log('   • Network connectivity issues');
    console.log('   • OneSignal API rate limiting');
  }
}

// Run the test
testOnboardingJourney().then(() => {
  console.log('\n🏁 Onboarding journey test completed');
  setTimeout(() => {
    process.exit(0);
  }, 6000); // Wait for async progress updates
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});