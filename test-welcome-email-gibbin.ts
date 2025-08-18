#!/usr/bin/env tsx

/**
 * Test welcome email to gibbin@gmail.com
 * Run with: npx tsx test-welcome-email-gibbin.ts
 */

import { oneSignalUserManagement, WelcomeEmailData } from './server/services/onesignal-user-management';

async function testWelcomeEmail() {
  console.log('🧪 Testing welcome email to gibbin@gmail.com');
  console.log('================================================');

  try {
    const welcomeData: WelcomeEmailData = {
      userName: 'Gibbin',
      userRole: 'director',
      dashboardUrl: 'https://distinkt.co/dashboard',
      supportEmail: 'support@distinkt.co'
    };

    console.log('📧 Sending welcome email with data:', {
      email: 'gibbin@gmail.com',
      userName: welcomeData.userName,
      userRole: welcomeData.userRole,
      dashboardUrl: welcomeData.dashboardUrl
    });

    const result = await oneSignalUserManagement.sendWelcomeEmail('gibbin@gmail.com', welcomeData);

    if (result) {
      console.log('✅ Welcome email sent successfully to gibbin@gmail.com');
      console.log('🎨 Professional welcome email with full formatting delivered');
    } else {
      console.log('❌ Failed to send welcome email');
      console.log('💡 This might be due to OneSignal configuration or API limits');
    }

  } catch (error) {
    console.error('❌ Error sending welcome email:', error.message);
    console.log('🔧 Check OneSignal configuration in environment variables');
  }
}

// Run the test
testWelcomeEmail().then(() => {
  console.log('\n🏁 Welcome email test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});