/**
 * Test script for Google Workspace email integration
 * Tests the email service and verifies Gmail SMTP connectivity
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';

async function testEmailSystem() {
  console.log('🧪 Testing Email System Integration');
  console.log('=====================================');

  try {
    // Step 1: Test basic health check
    console.log('\n1. Testing server health...');
    const healthResponse = await fetch(`${BASE_URL}/api/me`);
    console.log(`   Server status: ${healthResponse.status}`);

    // Step 2: Test email service configuration
    console.log('\n2. Testing email configuration...');
    const testEmailResponse = await fetch(`${BASE_URL}/api/email/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (testEmailResponse.ok) {
      const result = await testEmailResponse.json();
      console.log('   ✅ Email system configured successfully');
      console.log(`   📧 Test email sent to: ${result.recipient}`);
    } else {
      const error = await testEmailResponse.text();
      console.log('   ❌ Email system error:', error);
    }

    // Step 3: Check environment variables
    console.log('\n3. Environment configuration check...');
    console.log(`   Google Email Address: ${process.env.GOOGLE_EMAIL_ADDRESS ? '✅ Set' : '❌ Missing'}`);
    console.log(`   Google App Password: ${process.env.GOOGLE_APP_PASSWORD ? '✅ Set' : '❌ Missing'}`);

    console.log('\n🎉 Email system test completed!');
    console.log('\nNext steps:');
    console.log('- Email notifications will be sent for director matches');
    console.log('- Availability checks will trigger automated emails');
    console.log('- Document signing events will send notifications');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Verify Google App Password is correctly set');
    console.log('2. Check that the email address has 2FA enabled');
    console.log('3. Ensure server is running on port 5000');
  }
}

// Run the test
testEmailSystem();