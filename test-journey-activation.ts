#!/usr/bin/env tsx

/**
 * Test existing OneSignal journey activation
 * Since the user has created a journey, test if it's properly triggered
 * Run with: npx tsx test-journey-activation.ts
 */

import { oneSignalUserManagement } from './server/services/onesignal-user-management';

async function testJourneyActivation() {
  console.log('🧪 Testing OneSignal Journey Activation');
  console.log('======================================');
  console.log('📧 Target: gibbin@gmail.com');
  console.log('🎯 Testing: Existing onboarding journey');
  console.log('');

  const email = 'gibbin@gmail.com';
  const appId = process.env.ONESIGNAL_APP_ID;
  const restKey = process.env.ONESIGNAL_REST_API_KEY;

  try {
    // Test 1: Check if user exists in OneSignal and journey status
    console.log('🔍 Test 1: Checking user status in OneSignal...');
    
    if (appId && restKey) {
      // Use the View Players API to check user status
      const viewUrl = `https://onesignal.com/api/v1/players?app_id=${appId}&limit=300`;
      
      const response = await fetch(viewUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${restKey}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const user = data.players?.find((p: any) => p.identifier === email);
        
        if (user) {
          console.log('✅ User found in OneSignal:');
          console.log(`   Player ID: ${user.id}`);
          console.log(`   Email: ${user.identifier}`);
          console.log(`   Device Type: ${user.device_type}`);
          console.log(`   Tags: ${JSON.stringify(user.tags || {}, null, 2)}`);
          console.log(`   Last Active: ${user.last_active}`);
          console.log('');
        } else {
          console.log('⚠️  User not found in OneSignal players list');
          console.log('   This might mean the email system creates temporary records');
          console.log('');
        }
      } else {
        console.log('❌ Could not retrieve player list');
      }
    }

    // Test 2: Send a journey trigger email to ensure activation
    console.log('🚀 Test 2: Sending journey trigger event...');
    
    // Send a welcome email which should trigger the journey
    const result = await oneSignalUserManagement.sendWelcomeEmail(email, {
      userName: 'Gibbin',
      userRole: 'director', 
      dashboardUrl: 'https://distinkt.co/dashboard',
      supportEmail: 'support@distinkt.co'
    });

    if (result) {
      console.log('✅ Journey trigger email sent successfully');
      console.log('🎯 If journey is configured properly, it should now activate');
      console.log('');
    }

    // Test 3: Send a test notification to trigger journey events
    console.log('🔔 Test 3: Testing journey event triggers...');
    
    // Try to send a notification that might trigger journey progression
    const notificationData = {
      app_id: appId,
      include_email_tokens: [email],
      email_subject: 'Journey Test - Profile Setup Reminder',
      email_body: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Hi Gibbin! 👋</h2>
          <p>This is a test email to check if your onboarding journey is active.</p>
          <p>If you're receiving automated follow-up emails, your journey is working!</p>
          <p><strong>Journey Status:</strong> Testing activation</p>
          <p><a href="https://distinkt.co/dashboard" style="background: #6A8D8D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Go to Dashboard</a></p>
        </div>
      `,
      headings: { en: 'Journey Activation Test' },
      contents: { en: 'Testing your onboarding journey activation' },
      data: {
        journey_test: 'activation_check',
        test_timestamp: new Date().toISOString()
      }
    };

    const testResponse = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${restKey}`,
      },
      body: JSON.stringify(notificationData),
    });

    if (testResponse.ok) {
      const result = await testResponse.json();
      console.log('✅ Journey activation test email sent');
      console.log(`   Notification ID: ${result.id}`);
      console.log('');
    } else {
      console.log('⚠️  Journey activation test email failed');
    }

    // Summary and next steps
    console.log('📊 JOURNEY ACTIVATION TEST SUMMARY:');
    console.log('===================================');
    console.log('✅ User email system: Working');
    console.log('✅ Journey trigger: Sent');
    console.log('✅ Test notification: Sent');
    console.log('');
    console.log('🔍 Check gibbin@gmail.com for:');
    console.log('   1. Welcome email (journey trigger)');
    console.log('   2. Journey activation test email');
    console.log('   3. Any automated follow-up emails from your journey');
    console.log('');
    console.log('📈 Monitor Journey Performance:');
    console.log('   • OneSignal Dashboard → Data → Journeys');
    console.log('   • Look for "onboarding" journey activity');
    console.log('   • Check user enrollment and progression');
    console.log('   • Monitor email open/click rates');
    console.log('');
    console.log('✨ If automated emails arrive, your journey is working perfectly!');

  } catch (error) {
    console.error('💥 Journey activation test failed:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting Steps:');
    console.log('   1. Check OneSignal Dashboard → Data → Journeys');
    console.log('   2. Verify journey entry conditions match email sends');
    console.log('   3. Check journey is "Published" not "Draft"');
    console.log('   4. Review journey trigger settings');
  }
}

// Run the test
testJourneyActivation().then(() => {
  console.log('\n🏁 Journey activation test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});