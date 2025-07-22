#!/usr/bin/env node

/**
 * Simple Direct OneSignal Email Test
 * Bypasses the service layer to test email functionality directly
 */

const fetch = require('node-fetch');

async function testEmailDirect() {
  console.log('📧 Direct OneSignal Email Test');
  console.log('==============================');

  const appId = process.env.ONESIGNAL_APP_ID;
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

  if (!appId || !restApiKey) {
    console.log('❌ OneSignal credentials not configured');
    console.log('   Please ensure ONESIGNAL_APP_ID and ONESIGNAL_REST_API_KEY are set');
    return false;
  }

  console.log(`✅ OneSignal App ID: ${appId.substring(0, 8)}...`);
  console.log(`✅ OneSignal REST API Key: ${restApiKey.substring(0, 8)}...`);

  // Direct OneSignal API call for email notification
  const emailPayload = {
    app_id: appId,
    headings: { "en": "🧪 Test Email - Distinkt.co Platform" },
    contents: { "en": "This is a test email notification from your talent management platform. If you receive this email, the OneSignal email integration is working correctly!" },
    
    // Use external user ID approach (safer for testing)
    include_external_user_ids: ["admin_test_user"],
    
    // Email-specific settings
    email_subject: "🧪 Test Email - Distinkt.co Platform",
    email_body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9;">
        <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h1 style="color: #6A8D8D; margin-bottom: 20px; font-size: 24px;">✅ Email Test Successful!</h1>
          
          <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
            Congratulations! If you are reading this email, your OneSignal email integration is working perfectly.
          </p>
          
          <div style="background: #f0f8ff; padding: 20px; border-radius: 4px; margin: 20px 0;">
            <h3 style="color: #6A8D8D; margin-top: 0;">🎯 What This Means:</h3>
            <ul style="margin-bottom: 0;">
              <li>OneSignal credentials are properly configured</li>
              <li>Email delivery system is operational</li>
              <li>Multi-channel notifications are ready for production</li>
              <li>Talent availability checks can now be sent via email</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://distinkt.co/admin/dashboard" style="background: #6A8D8D; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">
              Visit Admin Dashboard
            </a>
          </div>
          
          <hr style="border: none; border-top: 1px solid #ddd; margin: 25px 0;">
          
          <div style="color: #666; font-size: 14px; text-align: center;">
            <p><strong>Test Details:</strong></p>
            <p>Sent via OneSignal REST API</p>
            <p>Time: ${new Date().toLocaleString()}</p>
            <p>App ID: ${appId.substring(0, 8)}...</p>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>This is a test email from Distinkt.co Talent Management Platform</p>
        </div>
      </div>
    `,
    email_from_name: "Distinkt Projects",
    email_from_address: "noreply@distinkt.co",
    
    // Notification URL
    url: "https://distinkt.co/admin/dashboard",
    
    // Custom data
    data: {
      type: "email_integration_test",
      timestamp: new Date().toISOString(),
      test_success: true
    }
  };

  try {
    console.log('\n🔄 Sending test email via OneSignal API...');
    
    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${restApiKey}`
      },
      body: JSON.stringify(emailPayload)
    });

    const result = await response.json();

    if (response.ok) {
      console.log('✅ Email notification sent successfully!');
      console.log(`📨 OneSignal ID: ${result.id}`);
      console.log(`📧 Recipients: ${result.recipients || 'Processing...'}`);
      console.log(`🎯 External User ID: admin_test_user`);
      
      console.log('\n📬 Next Steps:');
      console.log('1. Check your email inbox (admin@distinkt.co)');
      console.log('2. Check spam/junk folder if not in inbox');
      console.log('3. Verify OneSignal dashboard for delivery stats');
      console.log('4. Test with real talent email addresses');
      
      console.log('\n🎉 OneSignal Email Integration: WORKING!');
      return true;
    } else {
      console.log('❌ OneSignal API Error:');
      console.log(`   Status: ${response.status} ${response.statusText}`);
      console.log(`   Error: ${JSON.stringify(result, null, 2)}`);
      
      if (result.errors && result.errors.length > 0) {
        console.log('\n📝 Specific Errors:');
        result.errors.forEach(error => {
          console.log(`   • ${error}`);
        });
      }
      
      return false;
    }
  } catch (error) {
    console.log('❌ Request Failed:', error.message);
    return false;
  }
}

// Add user to OneSignal for email delivery
async function addUserToOneSignal() {
  console.log('\n👤 Adding test user to OneSignal...');
  
  const appId = process.env.ONESIGNAL_APP_ID;
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;
  
  const playerData = {
    app_id: appId,
    identifier: "admin@distinkt.co",
    external_user_id: "admin_test_user",
    tags: {
      user_type: "admin",
      email: "admin@distinkt.co",
      role: "admin"
    }
  };
  
  try {
    const response = await fetch('https://onesignal.com/api/v1/players', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${restApiKey}`
      },
      body: JSON.stringify(playerData)
    });
    
    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Test user added to OneSignal');
      console.log(`📱 Player ID: ${result.id}`);
    } else {
      console.log('⚠️  User may already exist or other issue:', result);
    }
    
    return response.ok;
  } catch (error) {
    console.log('❌ Failed to add user:', error.message);
    return false;
  }
}

async function runTest() {
  try {
    await addUserToOneSignal();
    const success = await testEmailDirect();
    
    if (success) {
      console.log('\n🚀 Email integration test completed successfully!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('✉️  Check your email: admin@distinkt.co');
    } else {
      console.log('\n❌ Email integration test failed');
      console.log('🔧 Check OneSignal configuration and try again');
    }
    
    process.exit(success ? 0 : 1);
  } catch (error) {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run the test
runTest();